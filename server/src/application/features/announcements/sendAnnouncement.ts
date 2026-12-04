import { AnnouncementAudience } from '../../../domain/enums.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator, fullName } from '../../common/currentProfile.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { adminUserIds, notify, registrarUserIds } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

export interface SendAnnouncementCommand { audience: AnnouncementAudience | null; title: string | null; message: string | null }

export const MaxMessageLength = 500

const validate = validator<SendAnnouncementCommand>((r) => {
  r.rule('Audience', (x) => x.audience).isInEnum(AnnouncementAudience)
  r.rule('Title', (x) => x.title).notEmpty().maximumLength(150)
  r.rule('Message', (x) => x.message).notEmpty().maximumLength(MaxMessageLength)
})

/** The Unit admin notifies everyone, or one group, in a single step. The sender is not notified. */
export async function sendAnnouncement(ctx: AppContext, command: SendAnnouncementCommand): Promise<{ id: number }> {
  await validate(command)
  const db = ctx.db
  const admin = await currentAdministrator(db, ctx.user)
  const audience = command.audience!
  const recipients = [...new Set((await recipientsOf(db, audience)).filter((id) => id !== ctx.user.userId))]
  const now = ctx.clock.utcNow()
  const title = command.title!.trim()
  const message = command.message!.trim()
  const announcement = await db.announcement.create({
    data: { audience, title, message, sentByName: fullName(admin), sentAt: now, recipientCount: recipients.length },
  })
  await notify(db, recipients, 'Announcement', title, message, NotificationLinks.Notifications, now)
  await ctx.audit.record('Communication', AuditActions.AnnouncementSent, `Sent "${title}" to ${audience} (${recipients.length} people)`)
  return { id: announcement.id }
}

async function recipientsOf(db: Db, audience: AnnouncementAudience): Promise<string[]> {
  const include = (group: AnnouncementAudience) => audience === 'Everyone' || audience === group
  const staff = audience === 'Everyone' || audience === 'Staff'
  const ids: string[] = []
  if (include('Students')) ids.push(...(await db.student.findMany({ select: { userId: true } })).map((s) => s.userId))
  if (include('Partners')) ids.push(...(await db.industryPartner.findMany({ select: { userId: true } })).map((p) => p.userId))
  if (staff || audience === 'Lecturers') ids.push(...(await db.lecturer.findMany({ select: { userId: true } })).map((l) => l.userId))
  if (staff) ids.push(...await registrarUserIds(db), ...await adminUserIds(db))
  return ids
}
