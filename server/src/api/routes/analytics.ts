import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { QueryReader } from '../http/binding.js'
import { getAnalytics } from '../../application/features/analytics/getAnalytics.js'

/** Aggregate trends for the Unit head and lecturers. No individual student is identified or ranked. */
export function analyticsRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, {
    method: 'GET', url: '/analytics', access: [Roles.Admin, Roles.Lecturer],
    handler: (ctx, req) => { const q = new QueryReader(req.query as Record<string, unknown>); return getAnalytics(ctx, q.done(q.int('weeks') ?? 12)) },
  })
}
