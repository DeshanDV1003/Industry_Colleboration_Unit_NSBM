import { currentStudent } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { KnowledgeCheckDto } from './practiceDtos.js'

/** The task's follow-up questions with any answers the student has already saved. */
export async function getKnowledgeCheck(ctx: AppContext, taskId: number): Promise<KnowledgeCheckDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const task = await db.industryTask.findFirst({ where: { id: taskId, status: 'Approved' }, include: { knowledgeQuestions: { orderBy: { sortOrder: 'asc' } } } })
  if (!task) throw NotFoundError.for('Task', taskId)
  const submission = await db.knowledgeCheckSubmission.findFirst({ where: { taskId, studentId: student.id }, include: { answers: true } })
  const hasAttempt = (await db.taskAttempt.count({ where: { taskId, studentId: student.id } })) > 0
  const answers = new Map((submission?.answers ?? []).map((a) => [a.questionId, a.text]))
  return {
    taskId, taskTitle: task.title, hasAttempt, submittedAt: submission?.submittedAt ?? null,
    questions: task.knowledgeQuestions.map((q) => ({ id: q.id, prompt: q.prompt, answer: answers.get(q.id) ?? null })),
  }
}
