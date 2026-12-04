import type { Prisma } from '@prisma/client'
import { LearningStage, type WorkSituation } from '../../../domain/enums.js'
import { compareText } from '../../../shared/text.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { TaskLibraryItemDto } from './practiceDtos.js'

export interface GetTaskLibraryQuery { careerPathId: number | null; level: LearningStage | null; situation: WorkSituation | null; search: string | null }

/** Approved industry tasks, filterable by role, level, work situation and text, with the student's own progress. */
export async function getTaskLibrary(ctx: AppContext, query: GetTaskLibraryQuery): Promise<TaskLibraryItemDto[]> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const where: Prisma.IndustryTaskWhereInput = { status: 'Approved' }
  if (query.careerPathId !== null) where.careerPathId = query.careerPathId
  if (query.level) where.level = query.level
  if (query.situation) where.situation = query.situation
  const term = query.search?.trim()
  if (term) {
    const contains = { contains: term, mode: 'insensitive' as const }
    where.OR = [{ title: contains }, { summary: contains }, { company: { name: contains } }]
  }
  const tasks = await db.industryTask.findMany({
    where,
    include: {
      company: { select: { name: true } }, careerPath: { select: { name: true, sortOrder: true } },
      skills: { select: { skill: { select: { name: true } } } }, _count: { select: { checks: true } },
      attempts: { where: { studentId: student.id }, select: { passedChecks: true } },
      knowledgeSubmissions: { where: { studentId: student.id }, select: { id: true } },
      assignments: { where: { studentId: student.id }, select: { lecturerName: true } },
    },
  })
  // Lecturer-assigned tasks first, then by role, level and title.
  return tasks
    .sort((a, b) => Number(b.assignments.length > 0) - Number(a.assignments.length > 0) || a.careerPath.sortOrder - b.careerPath.sortOrder
      || LearningStage.numberOf(a.level as LearningStage) - LearningStage.numberOf(b.level as LearningStage) || compareText(a.title, b.title))
    .map((t) => ({
      id: t.id, title: t.title, summary: t.summary, companyName: t.company.name, careerPathId: t.careerPathId, careerPathName: t.careerPath.name,
      level: t.level, situation: t.situation, estimatedMinutes: t.estimatedMinutes, skills: t.skills.map((s) => s.skill.name).sort(compareText),
      checkCount: t._count.checks, myAttemptCount: t.attempts.length,
      myBestPassedChecks: t.attempts.length === 0 ? null : Math.max(...t.attempts.map((a) => a.passedChecks)),
      knowledgeCheckDone: t.knowledgeSubmissions.length > 0, assignedBy: t.assignments[0]?.lecturerName ?? null,
    }))
}
