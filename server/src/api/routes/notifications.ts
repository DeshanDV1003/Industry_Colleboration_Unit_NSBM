import type { FastifyInstance } from 'fastify'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, QueryReader } from '../http/binding.js'
import { getMyNotifications } from '../../application/features/notifications/getMyNotifications.js'
import { markNotificationsRead } from '../../application/features/notifications/markNotificationsRead.js'
import { getWeeklyDigest } from '../../application/features/notifications/getWeeklyDigest.js'

/** Every signed-in person's notifications and weekly digest. */
export function notificationRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, {
    method: 'GET', url: '/me/notifications', access: 'authenticated',
    handler: (ctx, req) => {
      const q = new QueryReader(req.query as Record<string, unknown>)
      return getMyNotifications(ctx, q.done({ take: q.int('take') ?? 50, unreadOnly: q.bool('unreadOnly') ?? false }))
    },
  })
  endpoint(app, s, { method: 'POST', url: `/me/notifications/${int()}/read`, access: 'authenticated', status: 204, handler: (ctx, req) => markNotificationsRead(ctx, idOf(req.params)) })
  endpoint(app, s, { method: 'POST', url: '/me/notifications/read-all', access: 'authenticated', status: 204, handler: (ctx) => markNotificationsRead(ctx, null) })
  endpoint(app, s, { method: 'GET', url: '/me/digest', access: 'authenticated', handler: (ctx) => getWeeklyDigest(ctx) })
}
