import type { NotificationKind } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import { isCalendarEventVisibleTo, type CalendarVisibilityFacts } from '../../domain/entities/calendarEvent.js'
import type { Db } from './interfaces.js'
import { NotificationLinks } from './notificationLinks.js'

const truncate = (text: string, max: number) => (text.length <= max ? text : text.slice(0, max - 1) + '…')

/**
 * Writes notifications in the request's transaction, so they commit together with the change they describe:
 * a notification never exists for a change that failed. The notifications table is also the e-mail outbox.
 */
export async function notify(db: Db, userIds: string | Iterable<string>, kind: NotificationKind, title: string, body: string,
  link: string | null, at: Date): Promise<void> {
  const ids = typeof userIds === 'string' ? [userIds] : [...new Set(userIds)]
  if (ids.length === 0) return
  await db.notification.createMany({
    data: ids.map((recipientUserId) => ({
      recipientUserId, kind, title: truncate(title, 150), body: truncate(body, 500), link, createdAt: at,
    })),
  })
}

export async function studentUserId(db: Db, studentId: number): Promise<string> {
  const student = await db.student.findUniqueOrThrow({ where: { id: studentId }, select: { userId: true } })
  return student.userId
}

/** Every partner account at the company, so whoever is on duty sees it. */
export async function companyUserIds(db: Db, companyId: number): Promise<string[]> {
  return (await db.industryPartner.findMany({ where: { companyId }, select: { userId: true } })).map((p) => p.userId)
}

export async function adminUserIds(db: Db): Promise<string[]> {
  return (await db.administrator.findMany({ select: { userId: true } })).map((a) => a.userId)
}

export async function registrarUserIds(db: Db): Promise<string[]> {
  return (await db.registrar.findMany({ select: { userId: true } })).map((r) => r.userId)
}

/** Everyone a calendar event is visible to, decided by the same domain rule the calendar uses. */
export async function calendarAudienceUserIds(db: Db, event: CalendarVisibilityFacts): Promise<string[]> {
  const students = await db.student.findMany({ select: { userId: true, careerPathId: true } })
  const lecturers = (await db.lecturer.findMany({ select: { userId: true } })).map((l) => l.userId)
  const partners = (await db.industryPartner.findMany({ select: { userId: true } })).map((p) => p.userId)
  const registrars = await registrarUserIds(db)
  return [
    ...students.filter((s) => isCalendarEventVisibleTo(event, Roles.Student, s.careerPathId)).map((s) => s.userId),
    ...(isCalendarEventVisibleTo(event, Roles.Lecturer, null) ? lecturers : []),
    ...(isCalendarEventVisibleTo(event, Roles.Industry, null) ? partners : []),
    ...(isCalendarEventVisibleTo(event, Roles.Registrar, null) ? registrars : []),
  ]
}

/** The first message a new account receives; it is also its welcome e-mail. It never contains the password. */
export function notifyWelcome(db: Db, userId: string, firstName: string, email: string): Promise<void> {
  return notify(db, userId, 'Welcome', 'Welcome to the NSBM Industry Collaboration Unit',
    `Hello ${firstName}, your account is ready. Sign in with ${email} and the temporary password the Unit gave you, then change it from the user menu.`,
    NotificationLinks.Dashboard, new Date())
}

/** An account security alert. These are always e-mailed, even to people who turned e-mail updates off. */
export function notifySecurity(db: Db, userId: string, title: string, body: string): Promise<void> {
  return notify(db, userId, 'AccountSecurity', title, body, NotificationLinks.MySettings, new Date())
}
