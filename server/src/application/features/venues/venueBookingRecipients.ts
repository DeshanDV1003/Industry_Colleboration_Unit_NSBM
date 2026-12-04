import type { NotificationKind } from '../../../domain/enums.js'
import type { Db } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { adminUserIds, calendarAudienceUserIds, companyUserIds, notify, registrarUserIds } from '../../common/notifications.js'

/** A group told about a hall allocation, and the page that group opens. */
export interface BookingRecipientGroup { userIds: string[]; link: string }

interface BookingFacts {
  purpose: string; programme: string | null; academicYear: number | null
  industryEventId: number | null; calendarEventId: number | null
}

/**
 * Who hears about a hall allocation or its cancellation: the people attending (the cohort, the registered
 * students and the host company, or the calendar event's audience) and the Unit admins, who oversee every allocation.
 */
export async function bookingRecipients(db: Db, booking: BookingFacts, excludeUserId: string | null): Promise<BookingRecipientGroup[]> {
  const groups: BookingRecipientGroup[] = []
  if (booking.purpose === 'Lecture') {
    const students = await db.student.findMany({ where: { programme: booking.programme ?? '', academicYear: booking.academicYear ?? 0 }, select: { userId: true } })
    groups.push({ userIds: students.map((s) => s.userId), link: NotificationLinks.Calendar })
  } else if (booking.purpose === 'IndustryEvent' && booking.industryEventId !== null) {
    const eventId = booking.industryEventId
    const registrations = await db.eventRegistration.findMany({ where: { eventId }, select: { student: { select: { userId: true } } } })
    groups.push({ userIds: registrations.map((r) => r.student.userId), link: NotificationLinks.event(eventId) })
    const event = await db.industryEvent.findUniqueOrThrow({ where: { id: eventId }, select: { companyId: true } })
    groups.push({ userIds: await companyUserIds(db, event.companyId), link: NotificationLinks.PartnerEvents })
  } else if (booking.purpose === 'UnitEvent' && booking.calendarEventId !== null) {
    const calendarEvent = await db.calendarEvent.findUniqueOrThrow({ where: { id: booking.calendarEventId } })
    groups.push({ userIds: await calendarAudienceUserIds(db, calendarEvent), link: NotificationLinks.Calendar })
  }
  groups.push({ userIds: await adminUserIds(db), link: NotificationLinks.HallBookings })
  groups.push({ userIds: await registrarUserIds(db), link: NotificationLinks.HallBookings })
  return groups
    .map((g) => ({ ...g, userIds: [...new Set(g.userIds.filter((id) => id !== excludeUserId))] }))
    .filter((g) => g.userIds.length > 0)
}

/** One notification per person even when they belong to two groups (e.g. an admin who is also in the audience). */
export async function notifyAll(db: Db, groups: BookingRecipientGroup[], kind: NotificationKind, title: string, body: string, at: Date): Promise<void> {
  const told = new Set<string>()
  for (const group of groups) {
    const fresh = group.userIds.filter((id) => !told.has(id))
    fresh.forEach((id) => told.add(id))
    await notify(db, fresh, kind, title, body, group.link, at)
  }
}
