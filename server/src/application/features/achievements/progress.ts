import { ProgressLevelRules } from '../../../domain/rules/progressLevelRules.js'
import { StreakRules } from '../../../domain/rules/streakRules.js'
import { dateOnlyOf, weekStart } from '../../../shared/dates.js'
import type { Db } from '../../common/interfaces.js'
import type { ProgressDto } from './achievementDtos.js'

export const RecentWeekCount = 12

/** Builds a student's streak and roadmap level. Shared by the achievements page and the public profile card. */
export async function loadProgress(db: Db, student: { id: number; careerPathId: number | null }, today: Date): Promise<ProgressDto> {
  const days = await loadPracticeDays(db, student.id)
  const pathId = student.careerPathId
  const total = pathId !== null ? await db.roadmapStep.count({ where: { careerPathId: pathId } }) : 0
  const completed = pathId !== null ? await db.roadmapStepCompletion.count({ where: { studentId: student.id, roadmapStep: { careerPathId: pathId } } }) : 0
  const thisWeek = weekStart(today).getTime()
  return {
    currentStreak: StreakRules.currentStreak(days, today),
    bestStreak: StreakRules.bestStreak(days),
    activeThisWeek: days.some((d) => weekStart(d).getTime() === thisWeek),
    recentWeeks: StreakRules.recentWeeks(days, today, RecentWeekCount),
    level: ProgressLevelRules.levelFor(completed, total),
    roadmapCompleted: completed,
    roadmapTotal: total,
  }
}

/**
 * Every day the student practised: task attempts, knowledge checks, baseline, roadmap ticks, interview answers
 * (standard and AI) and sprint work. Only the dates are read; nothing about the content.
 */
async function loadPracticeDays(db: Db, studentId: number): Promise<Date[]> {
  const where = { studentId }
  const moments: Date[] = [
    ...(await db.taskAttempt.findMany({ where, select: { submittedAt: true } })).map((x) => x.submittedAt),
    ...(await db.knowledgeCheckSubmission.findMany({ where, select: { submittedAt: true } })).map((x) => x.submittedAt),
    ...(await db.baselineAttempt.findMany({ where, select: { completedAt: true } })).map((x) => x.completedAt),
    ...(await db.roadmapStepCompletion.findMany({ where, select: { completedAt: true } })).map((x) => x.completedAt),
    ...(await db.interviewAnswer.findMany({ where, select: { answeredAt: true } })).map((x) => x.answeredAt),
    ...(await db.sprintItemProgress.findMany({ where, select: { updatedAt: true } })).map((x) => x.updatedAt),
    ...(await db.aiInterviewTurn.findMany({ where: { speaker: 'Student', session: { studentId } }, select: { createdAt: true } })).map((x) => x.createdAt),
  ]
  const unique = new Map<number, Date>()
  for (const m of moments) { const d = dateOnlyOf(m); unique.set(d.getTime(), d) }
  return [...unique.values()]
}
