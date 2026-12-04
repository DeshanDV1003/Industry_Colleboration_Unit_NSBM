import { currentStudent } from '../../common/currentProfile.js'
import { BusinessRuleError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { ensureApprovedTask } from './practiceQueries.js'

export interface KnowledgeAnswerInput { questionId: number; text: string | null }
export interface SubmitKnowledgeCheckCommand { taskId: number; answers: KnowledgeAnswerInput[] }

export const MinimumAnswerLength = 20

const validate = validator<SubmitKnowledgeCheckCommand>((r) => {
  r.rule('TaskId', (x) => x.taskId).greaterThan(0)
  r.rule('Answers', (x) => x.answers).notEmpty()
  r.rule('Answers', (x) => x.answers).must((a) => new Set(a.map((x) => x.questionId)).size === a.length).withMessage('Each question can be answered only once.')
  r.forEach('Answers', (x) => x.answers, (a) =>
    a.rule('Text', (x) => x.text).must((t) => (t?.trim().length ?? 0) >= MinimumAnswerLength)
      .withMessage(`Explain each answer in at least ${MinimumAnswerLength} characters.`).maximumLength(4000))
})

/** Saves the student's written answers as practice evidence. Resubmitting replaces earlier answers. */
export async function submitKnowledgeCheck(ctx: AppContext, command: SubmitKnowledgeCheckCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  await ensureApprovedTask(db, command.taskId)
  if (!await db.taskAttempt.findFirst({ where: { taskId: command.taskId, studentId: student.id } }))
    throw new BusinessRuleError('Submit an attempt in the workbench before the knowledge check.')
  const questionIds = (await db.knowledgeQuestion.findMany({ where: { taskId: command.taskId }, select: { id: true } })).map((q) => q.id)
  const answered = new Set(command.answers.map((a) => a.questionId))
  if (answered.size !== questionIds.length || questionIds.some((id) => !answered.has(id)))
    throw new BusinessRuleError('Answer every follow-up question before submitting.')
  const answers = command.answers.map((a) => ({ questionId: a.questionId, text: a.text!.trim() }))
  const existing = await db.knowledgeCheckSubmission.findFirst({ where: { taskId: command.taskId, studentId: student.id } })
  const now = ctx.clock.utcNow()
  if (existing) {
    await db.knowledgeAnswer.deleteMany({ where: { submissionId: existing.id } })
    await db.knowledgeCheckSubmission.update({ where: { id: existing.id }, data: { submittedAt: now, answers: { create: answers } } })
  } else {
    await db.knowledgeCheckSubmission.create({ data: { studentId: student.id, taskId: command.taskId, submittedAt: now, answers: { create: answers } } })
  }
}
