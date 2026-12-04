import { currentPartner, fullName } from '../../common/currentProfile.js'
import { ForbiddenError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { notify, studentUserId } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

export interface ReviewTaskAttemptCommand { attemptId: number; comment: string | null; improvements: string | null }

const validate = validator<ReviewTaskAttemptCommand>((r) => {
  r.rule('AttemptId', (x) => x.attemptId).greaterThan(0)
  r.rule('Comment', (x) => x.comment).notEmpty().minimumLength(10).withMessage('Write a review comment of at least 10 characters.').maximumLength(2000)
  r.rule('Improvements', (x) => x.improvements).maximumLength(2000)
})

/** The company that set a task leaves review comments and improvement ideas on a student's attempt. */
export async function reviewTaskAttempt(ctx: AppContext, command: ReviewTaskAttemptCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  const attempt = await db.taskAttempt.findUnique({ where: { id: command.attemptId }, include: { task: { select: { title: true, companyId: true } } } })
  if (!attempt) throw NotFoundError.for('Attempt', command.attemptId)
  if (attempt.task.companyId !== partner.companyId) throw new ForbiddenError('Only the company that set this task can review attempts on it.')
  const now = ctx.clock.utcNow()
  const name = fullName(partner)
  await db.taskAttemptReview.create({
    data: {
      attemptId: command.attemptId, reviewerPartnerId: partner.id, reviewerName: name, comment: command.comment!.trim(),
      improvements: command.improvements?.trim() ? command.improvements.trim() : null, reviewedAt: now,
    },
  })
  await notify(db, await studentUserId(db, attempt.studentId), 'TaskReview', `Company feedback on ${attempt.task.title}`,
    `${name} reviewed your attempt.`, NotificationLinks.task(attempt.taskId), now)
}
