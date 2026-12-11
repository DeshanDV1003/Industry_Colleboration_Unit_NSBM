import type { Prisma } from '@prisma/client'
import { AuditCategory } from '../../../domain/enums.js'
import { addDays } from '../../../shared/dates.js'
import type { RulesFor } from '../../common/validation.js'

/** Filters shared by the audit log page and its export. Dates are inclusive days (UTC). */
export interface AuditFilter { category: AuditCategory | null; search: string | null; from: Date | null; to: Date | null }

export const auditFilterRules: RulesFor<AuditFilter> = (r) => {
  r.rule('Category', (x) => x.category).isInEnum(AuditCategory)
  r.rule('Search', (x) => x.search).maximumLength(100)
  r.rule('To', (x) => x.to).greaterThanOrEqualTo((x) => x.from).when((x) => x.from !== null && x.to !== null)
    .withMessage('The end date cannot be before the start date.')
}

/**
 * Entries matching the filter. Search looks at the actor, the summary, the action code and the subject (e.g. an
 * account's e-mail, so one search shows everything done to that account). Order newest first with auditOrder.
 */
export function auditWhere(filter: AuditFilter): Prisma.AuditEntryWhereInput {
  const where: Prisma.AuditEntryWhereInput = {}
  if (filter.category) where.category = filter.category
  if (filter.from || filter.to) where.at = { ...(filter.from ? { gte: filter.from } : {}), ...(filter.to ? { lt: addDays(filter.to, 1) } : {}) }
  const term = filter.search?.trim()
  if (term) {
    const contains = { contains: term, mode: 'insensitive' as const }
    where.OR = [{ actorName: contains }, { summary: contains }, { action: contains }, { subjectId: contains }, { ipAddress: contains }]
  }
  return where
}

export const auditOrder: Prisma.AuditEntryOrderByWithRelationInput[] = [{ at: 'desc' }, { id: 'desc' }]
