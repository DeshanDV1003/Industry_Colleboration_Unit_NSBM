import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator, fullName } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { applyReview, reviewRules, type ReviewCommand } from '../../common/moderation.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { companyUserIds, notify } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

const validate = validator<ReviewCommand>(reviewRules)

/** Approves a pending task (publishing it to students) or rejects it with a reason for the company. */
export async function reviewIndustryTask(ctx: AppContext, command: ReviewCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const reviewer = await currentAdministrator(db, ctx.user)
  const task = await db.industryTask.findUnique({ where: { id: command.id } })
  if (!task) throw NotFoundError.for('Task', command.id)
  const now = ctx.clock.utcNow()
  await db.industryTask.update({ where: { id: task.id }, data: applyReview(task, command, fullName(reviewer), now) })
  const approved = command.decision === 'Approve'
  await notify(db, await companyUserIds(db, task.companyId), 'ContentReviewed',
    approved ? `Approved: ${task.title}` : `Changes needed: ${task.title}`,
    approved ? 'Your industry task is now live for students.' : `The Unit asked for changes: ${command.note}`, NotificationLinks.PartnerTasks, now)
  await ctx.audit.record('Moderation', AuditActions.TaskReviewed,
    `${AuditActions.verdict(command.decision)} the industry task "${task.title}"` + (approved ? '' : `: ${command.note}`), 'Task', String(task.id))
}
