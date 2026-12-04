import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { CalendarEventInput } from './calendarDtos.js'
import { calendarEventData, ensureCalendarLinks, validateCalendarEvent } from './calendarEventInput.js'

export async function updateCalendarEvent(ctx: AppContext, id: number, input: CalendarEventInput | null): Promise<void> {
  await validateCalendarEvent({ id, event: input })
  const db = ctx.db
  await currentAdministrator(db, ctx.user)
  if (!await db.calendarEvent.findUnique({ where: { id } })) throw NotFoundError.for('Calendar event', id)
  await ensureCalendarLinks(db, input!)
  const updated = await db.calendarEvent.update({ where: { id }, data: calendarEventData(input!) })
  await ctx.audit.record('Communication', AuditActions.CalendarEventUpdated, `Updated the calendar event "${updated.title}"`, 'CalendarEvent', String(id))
}
