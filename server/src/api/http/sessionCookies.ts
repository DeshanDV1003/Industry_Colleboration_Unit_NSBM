import type { FastifyReply, FastifyRequest } from 'fastify'
import type { IssuedSession } from '../../application/common/interfaces.js'
import type { Settings } from '../../config/settings.js'
import { csrfTokenFor } from '../../infrastructure/identity/sessionStore.js'
import { csrfSecret } from '../composition.js'

/** The header the web app echoes the CSRF cookie in, on every request that changes something. */
export const CsrfHeader = 'x-csrf-token'

/**
 * Sets the session cookie (httpOnly: page scripts cannot read it, so a script injected into the page cannot steal
 * the session) and the CSRF cookie (readable by the app, which sends it back in the X-CSRF-Token header).
 * SameSite=Strict keeps both off requests started by other sites; Secure keeps them off plain HTTP.
 */
export function setSessionCookies(reply: FastifyReply, settings: Settings, session: IssuedSession): void {
  const common = {
    path: '/', sameSite: 'strict' as const, secure: settings.session.secureCookies,
    maxAge: Math.max(1, Math.floor((session.expiresAt.getTime() - Date.now()) / 1000)),
  }
  reply.setCookie(settings.session.cookieName, session.token, { ...common, httpOnly: true })
  reply.setCookie(settings.session.csrfCookieName, csrfTokenFor(session.token, csrfSecret(settings)), { ...common, httpOnly: false })
}

export function clearSessionCookies(reply: FastifyReply, settings: Settings): void {
  const common = { path: '/', sameSite: 'strict' as const, secure: settings.session.secureCookies }
  reply.clearCookie(settings.session.cookieName, { ...common, httpOnly: true })
  reply.clearCookie(settings.session.csrfCookieName, common)
}

export function sessionTokenOf(request: FastifyRequest, settings: Settings): string | undefined {
  return request.cookies?.[settings.session.cookieName]
}
