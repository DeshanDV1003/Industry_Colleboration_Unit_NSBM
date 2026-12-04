import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'

export async function deleteCalendarEvent(ctx: AppContext, id: number): Promise<void> {
  const db = ctx.db
  await currentAdministrator(db, ctx.user)
  const event = await db.calendarEvent.findUnique({ where: { id } })
  if (!event) throw NotFoundError.for('Calendar event', id)
  await ctx.audit.record('Communication', AuditActions.CalendarEventDeleted, `Removed "${event.title}" from the calendar`, 'CalendarEvent', String(id))
  await db.calendarEvent.delete({ where: { id } })
}
