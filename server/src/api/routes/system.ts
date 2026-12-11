import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { getSystemHealth } from '../../application/features/system/getSystemHealth.js'

/** The Unit admin's System health page. */
export function systemRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, { method: 'GET', url: '/system/health', access: [Roles.Admin], handler: (ctx) => getSystemHealth(ctx) })
}
