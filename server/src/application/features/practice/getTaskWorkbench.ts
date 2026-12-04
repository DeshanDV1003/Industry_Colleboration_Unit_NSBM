import { compareText } from '../../../shared/text.js'
import { currentStudent } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { WorkbenchDto } from './practiceDtos.js'
import { loadChecks, toAttemptDto } from './practiceQueries.js'

/** A task with its starter code and check descriptions (never the patterns), plus the student's attempts. */
export async function getTaskWorkbench(ctx: AppContext, taskId: number): Promise<WorkbenchDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const t = await db.industryTask.findFirst({
    where: { id: taskId, status: 'Approved' },
    include: {
      company: { select: { name: true } }, careerPath: { select: { name: true } }, skills: { select: { skill: { select: { name: true } } } },
      checks: { orderBy: { sortOrder: 'asc' } }, _count: { select: { knowledgeQuestions: true } },
    },
  })
  if (!t) throw NotFoundError.for('Task', taskId)
  const checks = await loadChecks(db, taskId)
  const attempts = await db.taskAttempt.findMany({
    where: { taskId, studentId: student.id }, orderBy: { attemptNumber: 'desc' }, include: { checkResults: true, reviews: true },
  })
  const submission = await db.knowledgeCheckSubmission.findFirst({ where: { taskId, studentId: student.id }, select: { submittedAt: true } })
  return {
    task: {
      id: t.id, title: t.title, summary: t.summary, instructions: t.instructions, companyName: t.company.name, careerPathName: t.careerPath.name,
      level: t.level, situation: t.situation, estimatedMinutes: t.estimatedMinutes, starterLanguage: t.starterLanguage, starterCode: t.starterCode,
      skills: t.skills.map((s) => s.skill.name).sort(compareText), checks: t.checks.map((c) => ({ id: c.id, description: c.description })),
      knowledgeQuestionCount: t._count.knowledgeQuestions,
    },
    attempts: attempts.map((a) => toAttemptDto(a, checks)),
    knowledgeCheckSubmittedAt: submission?.submittedAt ?? null,
  }
}
