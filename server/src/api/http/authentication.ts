import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { AuditActions } from '../../application/common/auditActions.js'
import { createAuditTrail } from '../../infrastructure/services/auditTrail.js'
import { csrfTokenMatches, SessionValidator } from '../../infrastructure/identity/sessionStore.js'
import { csrfSecret, type AppServices } from '../composition.js'
import type { Access } from './endpoint.js'
import { clearSessionCookies, CsrfHeader, sessionTokenOf } from './sessionCookies.js'

const Anonymous = { userId: null, role: null, sessionId: null }
const SafeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Session-cookie authentication with CSRF protection.
 *
 * - The session cookie is checked on every request: revoked, idle, expired or deactivated sessions are refused at once.
 * - A request that changes something (anything but GET/HEAD/OPTIONS) on a session must carry the CSRF token in the
 *   X-CSRF-Token header; without it the request is refused with 403 and audited.
 * - Unauthenticated calls get 401, calls from the wrong role 403 (audited), both with an empty body.
 */
export function registerAuthentication(app: FastifyInstance, services: AppServices): void {
  const { settings, prisma, clock } = services
  const validator = new SessionValidator(prisma as never, settings.session, clock)
  const secret = csrfSecret(settings)
  app.decorateRequest('currentUser', null as never)

  const auditSecurity = async (request: FastifyRequest, action: string, summary: string) => {
    try {
      await createAuditTrail(prisma as never, request.currentUser, clock, request.ip).record('Security', action, summary)
    } catch (error) {
      request.log.error({ err: error }, 'Could not write a security audit entry')
    }
  }

  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    request.currentUser = Anonymous
    const token = sessionTokenOf(request, settings)
    let authenticated = false
    if (token) {
      const session = await validator.validate(token)
      if (session) {
        request.currentUser = { userId: session.userId, role: session.role, sessionId: session.sessionId }
        authenticated = true
      } else {
        // A stale cookie is removed, so the browser stops sending it.
        clearSessionCookies(reply, settings)
      }
    }

    const access = (request.routeOptions.config as { access?: Access } | undefined)?.access
    if (access === undefined) return

    if (authenticated && !SafeMethods.has(request.method) && !csrfTokenMatches(token!, secret, request.headers[CsrfHeader] as string | undefined)) {
      await auditSecurity(request, AuditActions.CsrfRejected, `Refused ${request.method} ${request.routeOptions.url}: missing or wrong CSRF token`)
      return reply.status(403).send()
    }

    if (access === 'anonymous') return
    if (!authenticated) return reply.status(401).send()
    if (access !== 'authenticated' && !access.includes(request.currentUser.role ?? '')) {
      await auditSecurity(request, AuditActions.AccessDenied, `Refused ${request.method} ${request.routeOptions.url} (role ${request.currentUser.role})`)
      return reply.status(403).send()
    }
  })
}
