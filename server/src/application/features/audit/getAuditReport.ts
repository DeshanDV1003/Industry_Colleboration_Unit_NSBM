import { dateOnlyOf, formatDayMonthYear } from '../../../shared/dates.js'
import type { AppContext } from '../../common/interfaces.js'
import { col, dateCell, timeCell, type ReportTable } from '../../common/reports/reportTable.js'
import { validator } from '../../common/validation.js'
import { auditFilterRules, auditOrder, auditWhere, type AuditFilter } from './auditFilter.js'

export const MaxRows = 10_000

const Columns = [col('Date (UTC)', 'Date'), col('Time (UTC)', 'Time'), col('Who'), col('Role'), col('Area'), col('Action'), col('What happened'), col('IP address')]

const validate = validator<{ filter: AuditFilter }>((r) => r.child('Filter', (x) => x.filter, auditFilterRules))

/** The filtered audit log as a report table, for Excel. Capped so an export stays a sensible size. */
export async function getAuditReport(ctx: AppContext, filter: AuditFilter): Promise<ReportTable> {
  await validate({ filter })
  const entries = await ctx.db.auditEntry.findMany({ where: auditWhere(filter), orderBy: auditOrder, take: MaxRows + 1 })
  const capped = entries.length > MaxRows
  const rows = entries.slice(0, MaxRows).map((e) => [dateCell(dateOnlyOf(e.at)), timeCell(e.at), e.actorName, e.actorRole, e.category, e.action, e.summary, e.ipAddress])
  const scope: string[] = []
  if (filter.category) scope.push(filter.category)
  if (filter.from) scope.push(`from ${formatDayMonthYear(filter.from)}`)
  if (filter.to) scope.push(`to ${formatDayMonthYear(filter.to)}`)
  if (filter.search?.trim()) scope.push(`matching "${filter.search.trim()}"`)
  const subtitle = (scope.length === 0 ? 'All entries' : scope.join(' · ')) + ` · ${rows.length} entries`
    + (capped ? ` (first ${MaxRows}; narrow the filters for the rest)` : '')
  return { title: 'Audit log', subtitle, columns: Columns, rows, fileStem: 'audit-log' }
}
