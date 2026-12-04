import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import type { AppServices } from '../composition.js'
import type { Access } from './endpoint.js'

const Anonymous = { userId: null, role: null }

/**
 * Bearer-token authentication. A valid token whose account has since been deactivated is refused at once, not when
 * the token expires. Unauthenticated calls get 401 and calls from the wrong role 403, both with an empty body.
 */
export function registerAuthentication(app: FastifyInstance, services: AppServices): void {
  app.decorateRequest('currentUser', null as never)

  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    request.currentUser = Anonymous
    const header = request.headers.authorization
    let authenticated = false
    if (header?.startsWith('Bearer ')) {
      const token = await services.tokens.verify(header.slice(7).trim())
      if (token) {
        const active = (await services.prisma.user.count({ where: { id: token.userId, isActive: true } })) > 0
        if (active) {
          request.currentUser = { userId: token.userId, role: token.role }
          authenticated = true
        }
      }
    }

    const access = (request.routeOptions.config as { access?: Access } | undefined)?.access
    if (access === undefined || access === 'anonymous') return
    if (!authenticated) {
      reply.header('www-authenticate', 'Bearer')
      return reply.status(401).send()
    }
    if (access !== 'authenticated' && !access.includes(request.currentUser.role ?? '')) return reply.status(403).send()
  })
}
