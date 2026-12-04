import type { FastifyInstance, FastifyRequest } from 'fastify'
import { AuditCategory } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint, FileResult } from '../http/endpoint.js'
import { JsonReader, QueryReader } from '../http/binding.js'
import { getAuditLog } from '../../application/features/audit/getAuditLog.js'
import { getAuditReport } from '../../application/features/audit/getAuditReport.js'
import type { AuditFilter } from '../../application/features/audit/auditFilter.js'
import { getMyPortfolio } from '../../application/features/portfolio/getMyPortfolio.js'
import { getMyCv } from '../../application/features/cvStudio/getMyCv.js'
import { saveMyCv } from '../../application/features/cvStudio/saveMyCv.js'
import { findCvKeywords } from '../../application/features/cvStudio/findCvKeywords.js'

const readFilter = (q: QueryReader): AuditFilter => ({ category: q.enum('category', AuditCategory), search: q.str('search'), from: q.date('from'), to: q.date('to') })
const query = (req: FastifyRequest) => new QueryReader(req.query as Record<string, unknown>)

/** The audit log, and the student's portfolio and CV. */
export function recordRoutes(app: FastifyInstance, s: AppServices): void {
  const admin = [Roles.Admin]
  const student = [Roles.Student]
  endpoint(app, s, {
    method: 'GET', url: '/audit', access: admin,
    handler: (ctx, req) => { const q = query(req); const filter = readFilter(q); const page = q.int('page') ?? 1; return getAuditLog(ctx, q.done({ filter, page })) },
  })
  endpoint(app, s, {
    method: 'GET', url: '/audit/export', access: admin,
    handler: async (ctx, req) => {
      const q = query(req)
      const table = await getAuditReport(ctx, q.done(readFilter(q)))
      return new FileResult(await ctx.reports.writeExcel(table, ctx.clock.utcNow()))
    },
  })
  endpoint(app, s, { method: 'GET', url: '/me/portfolio', access: student, handler: (ctx) => getMyPortfolio(ctx) })
  endpoint(app, s, { method: 'GET', url: '/me/cv', access: student, handler: (ctx) => getMyCv(ctx) })
  endpoint(app, s, {
    method: 'PUT', url: '/me/cv', access: student, status: 204,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return saveMyCv(ctx, b.done({
        headline: b.str('headline'), summary: b.str('summary'), education: b.str('education'), projects: b.str('projects'),
        gitHubUrl: b.str('gitHubUrl'), linkedInUrl: b.str('linkedInUrl'),
      }))
    },
  })
  endpoint(app, s, {
    method: 'POST', url: '/me/cv/keywords', access: student, transaction: false,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return findCvKeywords(ctx, b.done(b.str('text'))) },
  })
}
