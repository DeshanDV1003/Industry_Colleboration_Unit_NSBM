import type { AuditCategory } from '../../domain/enums.js'
import type { AuditTrail, Clock, CurrentUser, Db } from '../../application/common/interfaces.js'

const nameOf = (u: { firstName: string; lastName: string } | null) => {
  const name = u ? `${u.firstName} ${u.lastName}`.trim() : ''
  return name.length === 0 ? 'Unknown' : name
}

/**
 * Adds audit entries in the request's transaction. Entries are written once and never changed or deleted, so the
 * actor's name and role are copied in: the record stays readable after the account changes or is removed.
 */
export function createAuditTrail(db: Db, user: CurrentUser, clock: Clock, ipAddress: string | null = null): AuditTrail {
  let actorName: string | null = null

  const add = (actorUserId: string | null, name: string, actorRole: string | null, category: AuditCategory, action: string,
    summary: string, subjectType: string | null, subjectId: string | null) =>
    db.auditEntry.create({
      data: {
        at: clock.utcNow(), actorUserId, actorName: name, actorRole, category, action,
        summary: summary.length <= 500 ? summary : summary.slice(0, 499) + '…',
        subjectType, subjectId, ipAddress: ipAddress?.slice(0, 64) ?? null,
      },
    })

  return {
    async record(category, action, summary, subjectType = null, subjectId = null) {
      if (actorName === null) {
        const u = user.userId ? await db.user.findUnique({ where: { id: user.userId }, select: { firstName: true, lastName: true } }) : null
        actorName = nameOf(u)
      }
      await add(user.userId, actorName, user.role, category, action, summary, subjectType, subjectId)
    },
    async recordFor(actorUserId, category, action, summary, subjectType = null, subjectId = null) {
      const u = await db.user.findUnique({ where: { id: actorUserId }, select: { firstName: true, lastName: true, role: true } })
      await add(actorUserId, nameOf(u), u?.role ?? null, category, action, summary, subjectType, subjectId)
    },
  }
}
