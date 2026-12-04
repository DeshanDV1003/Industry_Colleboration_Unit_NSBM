import { formatDayMonth, formatDayMonthYear } from '../../../shared/dates.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator, fullName } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { applyReview, reviewRules, type ReviewCommand } from '../../common/moderation.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { companyUserIds, notify, registrarUserIds } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

const validate = validator<ReviewCommand>(reviewRules)

/** Publishes a pending event to students, or returns it to the company with a reason. */
export async function reviewIndustryEvent(ctx: AppContext, command: ReviewCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const reviewer = await currentAdministrator(db, ctx.user)
  const event = await db.industryEvent.findUnique({ where: { id: command.id }, include: { company: { select: { name: true } } } })
  if (!event) throw NotFoundError.for('Event', command.id)
  const now = ctx.clock.utcNow()
  await db.industryEvent.update({ where: { id: event.id }, data: applyReview(event, command, fullName(reviewer), now) })
  const approved = command.decision === 'Approve'
  await notify(db, await companyUserIds(db, event.companyId), 'ContentReviewed',
    approved ? `Approved: ${event.title}` : `Changes needed: ${event.title}`,
    approved ? 'Your event is now open for student registration.' : `The Unit asked for changes: ${command.note}`, NotificationLinks.PartnerEvents, now)
  // Approval is the moment students can register, so every student hears about it,
  // and the registrar can allocate a hall for an on-campus event.
  if (approved) {
    await notify(db, await registrarUserIds(db), 'HallNeeded', `Hall needed: ${event.title}`,
      `${event.company.name}, ${formatDayMonthYear(event.startDate)}, up to ${event.capacity} people.`, NotificationLinks.HallBookings, now)
    const students = (await db.student.findMany({ select: { userId: true } })).map((s) => s.userId)
    await notify(db, students, 'IndustryEvent', `New event: ${event.title}`,
      `${event.company.name} is hosting it on ${formatDayMonth(event.startDate)}. Register by ${formatDayMonth(event.registrationClosesOn)}.`,
      NotificationLinks.event(event.id), now)
  }
  await ctx.audit.record('Moderation', AuditActions.EventReviewed,
    `${AuditActions.verdict(command.decision)} the partner event "${event.title}"` + (approved ? '' : `: ${command.note}`), 'IndustryEvent', String(event.id))
}
