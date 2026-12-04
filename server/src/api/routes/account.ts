import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { JsonReader, QueryReader } from '../http/binding.js'
import { getMyEmailPreferences } from '../../application/features/emailPreferences/getMyEmailPreferences.js'
import { updateMyEmailPreferences } from '../../application/features/emailPreferences/updateMyEmailPreferences.js'
import { getReadiness } from '../../application/features/readiness/getReadiness.js'
import { updateAdminProfile } from '../../application/features/settings/updateAdminProfile.js'
import { resetDemoData } from '../../application/features/settings/resetDemoData.js'
import { sendTestEmail } from '../../application/features/settings/sendTestEmail.js'

/** E-mail choices for everyone, a student's readiness, and the admin's platform settings. */
export function accountRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, { method: 'GET', url: '/me/email-preferences', access: 'authenticated', handler: (ctx) => getMyEmailPreferences(ctx) })
  endpoint(app, s, {
    method: 'PUT', url: '/me/email-preferences', access: 'authenticated', status: 204,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return updateMyEmailPreferences(ctx, b.done({ notificationsByEmail: b.bool('notificationsByEmail'), weeklyDigestByEmail: b.bool('weeklyDigestByEmail') }))
    },
  })
  endpoint(app, s, {
    method: 'GET', url: '/me/readiness', access: [Roles.Student],
    handler: (ctx, req) => { const q = new QueryReader(req.query as Record<string, unknown>); return getReadiness(ctx, q.done(q.int('vacancyId'))) },
  })
  const admin = [Roles.Admin]
  endpoint(app, s, {
    method: 'PUT', url: '/settings/profile', access: admin, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return updateAdminProfile(ctx, b.done({ designation: b.str('designation') })) },
  })
  // The reset replaces most tables, so it manages its own saves instead of one long request transaction.
  endpoint(app, s, { method: 'POST', url: '/settings/demo-reset', access: admin, status: 204, transaction: false, handler: (ctx) => resetDemoData(ctx) })
  endpoint(app, s, { method: 'POST', url: '/settings/test-email', access: admin, handler: (ctx) => sendTestEmail(ctx) })
}
