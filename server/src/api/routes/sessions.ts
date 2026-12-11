import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { getMySessions } from '../../application/features/sessions/getMySessions.js'
import { revokeMyOtherSessions, revokeMySession } from '../../application/features/sessions/revokeMySession.js'
import { getUserSessions, revokeUserSessions } from '../../application/features/sessions/userSessions.js'

const sessionIdOf = (params: unknown) => (params as { sessionId: string }).sessionId
const userIdOf = (params: unknown) => (params as { userId: string }).userId
const uuid = String.raw`^[0-9a-fA-F-]{36}$`

/** Signed-in sessions: your own devices, and the Unit admin's "sign out everywhere" for an account. */
export function sessionRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, { method: 'GET', url: '/me/sessions', access: 'authenticated', handler: (ctx) => getMySessions(ctx) })
  endpoint(app, s, { method: 'POST', url: '/me/sessions/revoke-others', access: 'authenticated', handler: (ctx) => revokeMyOtherSessions(ctx) })
  endpoint(app, s, {
    method: 'DELETE', url: `/me/sessions/:sessionId(${uuid})`, access: 'authenticated', status: 204,
    handler: (ctx, req) => revokeMySession(ctx, sessionIdOf(req.params)),
  })
  endpoint(app, s, { method: 'GET', url: '/users/:userId/sessions', access: [Roles.Admin], handler: (ctx, req) => getUserSessions(ctx, userIdOf(req.params)) })
  endpoint(app, s, { method: 'DELETE', url: '/users/:userId/sessions', access: [Roles.Admin], handler: (ctx, req) => revokeUserSessions(ctx, userIdOf(req.params)) })
}
