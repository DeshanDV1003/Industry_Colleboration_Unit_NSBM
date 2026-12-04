import { currentPartner, fullName } from '../../common/currentProfile.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { notify, studentUserId } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

export interface ReplyToMentorQuestionCommand { questionId: number; reply: string | null }

const validate = validator<ReplyToMentorQuestionCommand>((r) => {
  r.rule('QuestionId', (x) => x.questionId).greaterThan(0)
  r.rule('Reply', (x) => x.reply).notEmpty().minimumLength(20).withMessage('Write a helpful reply of at least 20 characters.').maximumLength(4000)
})

/** An industry partner answers a student's question. Each question gets one mentor reply. */
export async function replyToMentorQuestion(ctx: AppContext, command: ReplyToMentorQuestionCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  const company = await db.company.findUniqueOrThrow({ where: { id: partner.companyId }, select: { name: true } })
  const question = await db.mentorQuestion.findUnique({ where: { id: command.questionId } })
  if (!question) throw NotFoundError.for('Mentor question', command.questionId)
  if (question.reply !== null) throw new BusinessRuleError('This question has already been answered by a mentor.')
  const now = ctx.clock.utcNow()
  const name = fullName(partner)
  await db.mentorQuestion.update({ where: { id: question.id }, data: { reply: command.reply!.trim(), repliedBy: name, repliedByCompany: company.name, repliedAt: now } })
  await notify(db, await studentUserId(db, question.studentId), 'MentorReply', `A mentor answered: ${question.title}`,
    `${name} from ${company.name} replied to your question.`, NotificationLinks.MentorCenter, now)
}
