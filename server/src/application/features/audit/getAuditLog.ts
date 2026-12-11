import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { auditFilterRules, auditOrder, auditWhere, type AuditFilter } from './auditFilter.js'

export interface AuditEntryDto { id: number; at: Date; actorName: string; actorRole: string | null; category: string; action: string; summary: string; ipAddress: string | null }
export interface AuditPageDto { items: AuditEntryDto[]; total: number; page: number; pageSize: number }
export interface GetAuditLogQuery { filter: AuditFilter; page: number }

export const PageSize = 50

const validate = validator<GetAuditLogQuery>((r) => {
  r.child('Filter', (x) => x.filter, auditFilterRules)
  r.rule('Page', (x) => x.page).greaterThanOrEqualTo(1)
})

/** One page of the audit log, newest first. */
export async function getAuditLog(ctx: AppContext, query: GetAuditLogQuery): Promise<AuditPageDto> {
  await validate(query)
  const where = auditWhere(query.filter)
  const total = await ctx.db.auditEntry.count({ where })
  const items = await ctx.db.auditEntry.findMany({ where, orderBy: auditOrder, skip: (query.page - 1) * PageSize, take: PageSize })
  return {
    items: items.map((e) => ({ id: e.id, at: e.at, actorName: e.actorName, actorRole: e.actorRole, category: e.category, action: e.action, summary: e.summary, ipAddress: e.ipAddress })),
    total, page: query.page, pageSize: PageSize,
  }
}
