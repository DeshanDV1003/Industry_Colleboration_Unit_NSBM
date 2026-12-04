import { dateOnlyOf, formatDayMonthYear } from '../../../shared/dates.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { calendarAudienceUserIds, notify } from '../../common/notifications.js'
import type { CalendarEventInput } from './calendarDtos.js'
import { calendarEventData, ensureCalendarLinks, validateCalendarEvent } from './calendarEventInput.js'

/** The Unit admin adds an event, programme, task release or interview drive to the year calendar. */
export async function createCalendarEvent(ctx: AppContext, input: CalendarEventInput | null): Promise<{ id: number }> {
  await validateCalendarEvent({ event: input })
  const db = ctx.db
  await currentAdministrator(db, ctx.user)
  await ensureCalendarLinks(db, input!)
  const created = await db.calendarEvent.create({ data: calendarEventData(input!) })
  const now = ctx.clock.utcNow()
  // Only upcoming events are announced; back-filling past events stays quiet.
  if (created.endDate >= dateOnlyOf(now))
    await notify(db, await calendarAudienceUserIds(db, created), 'CalendarEvent', `New on the calendar: ${created.title}`,
      `Starts ${formatDayMonthYear(created.startDate)}.`, NotificationLinks.Calendar, now)
  await ctx.audit.record('Communication', AuditActions.CalendarEventCreated,
    `Added "${created.title}" to the calendar (${formatDayMonthYear(created.startDate)})`, 'CalendarEvent', String(created.id))
  return { id: created.id }
}
