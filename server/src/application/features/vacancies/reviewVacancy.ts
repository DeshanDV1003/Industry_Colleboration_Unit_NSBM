import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator, fullName } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { applyReview, reviewRules, type ReviewCommand } from '../../common/moderation.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { companyUserIds, notify } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

const validate = validator<ReviewCommand>(reviewRules)

/** Publishes a pending vacancy in the match center, or rejects it with a reason for the company. */
export async function reviewVacancy(ctx: AppContext, command: ReviewCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const reviewer = await currentAdministrator(db, ctx.user)
  const vacancy = await db.vacancy.findUnique({ where: { id: command.id } })
  if (!vacancy) throw NotFoundError.for('Vacancy', command.id)
  const now = ctx.clock.utcNow()
  await db.vacancy.update({ where: { id: vacancy.id }, data: applyReview(vacancy, command, fullName(reviewer), now) })
  const approved = command.decision === 'Approve'
  await notify(db, await companyUserIds(db, vacancy.companyId), 'ContentReviewed',
    approved ? `Approved: ${vacancy.title}` : `Changes needed: ${vacancy.title}`,
    approved ? 'Your vacancy is now live for students.' : `The Unit asked for changes: ${command.note}`, NotificationLinks.PartnerVacancies, now)
  await ctx.audit.record('Moderation', AuditActions.VacancyReviewed,
    `${AuditActions.verdict(command.decision)} the vacancy "${vacancy.title}"` + (approved ? '' : `: ${command.note}`), 'Vacancy', String(vacancy.id))
}
