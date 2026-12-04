import { SkillSignalRules } from '../../../domain/rules/skillSignalRules.js'
import { compareText } from '../../../shared/text.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext, Db } from '../../common/interfaces.js'

export interface CareerChoiceDto { id: number; slug: string; name: string; tagline: string; selectedAt: Date | null }
export interface RoadmapProgressDto { completed: number; total: number; percent: number; nextStepTitle: string | null }
export interface BaselineSummaryDto { completedAt: Date; scorePercent: number; strongSkills: string[]; focusSkills: string[] }
/** Headline learning status for the student dashboard. */
export interface StudentOverviewDto { careerPath: CareerChoiceDto | null; roadmap: RoadmapProgressDto; baseline: BaselineSummaryDto | null }

const NoRoadmap: RoadmapProgressDto = { completed: 0, total: 0, percent: 0, nextStepTitle: null }

export async function getStudentOverview(ctx: AppContext): Promise<StudentOverviewDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = student.careerPathId
  if (pathId === null) return { careerPath: null, roadmap: NoRoadmap, baseline: null }
  const p = await db.careerPath.findUniqueOrThrow({ where: { id: pathId } })
  return {
    careerPath: { id: p.id, slug: p.slug, name: p.name, tagline: p.tagline, selectedAt: student.careerPathSelectedAt },
    roadmap: await loadRoadmap(db, student.id, pathId),
    baseline: await loadBaseline(db, student.id, pathId),
  }
}

async function loadRoadmap(db: Db, studentId: number, pathId: number): Promise<RoadmapProgressDto> {
  const steps = await db.roadmapStep.findMany({ where: { careerPathId: pathId }, orderBy: { sortOrder: 'asc' }, select: { id: true, title: true } })
  const done = new Set((await db.roadmapStepCompletion.findMany({ where: { studentId, roadmapStep: { careerPathId: pathId } }, select: { roadmapStepId: true } })).map((c) => c.roadmapStepId))
  const completed = steps.filter((s) => done.has(s.id)).length
  return { completed, total: steps.length, percent: SkillSignalRules.percent(completed, steps.length), nextStepTitle: steps.find((s) => !done.has(s.id))?.title ?? null }
}

async function loadBaseline(db: Db, studentId: number, pathId: number): Promise<BaselineSummaryDto | null> {
  const latest = await db.baselineAttempt.findFirst({
    where: { studentId, careerPathId: pathId }, orderBy: { completedAt: 'desc' },
    include: { answers: { select: { isCorrect: true, question: { select: { skill: { select: { name: true } } } } } } },
  })
  if (!latest) return null
  const bySkill = new Map<string, { correct: number; total: number }>()
  for (const a of latest.answers) {
    const g = bySkill.get(a.question.skill.name) ?? { correct: 0, total: 0 }
    g.total++
    if (a.isCorrect) g.correct++
    bySkill.set(a.question.skill.name, g)
  }
  const signals = [...bySkill].map(([skill, g]) => ({ skill, signal: SkillSignalRules.classify(g.correct, g.total) }))
    .sort((a, b) => compareText(a.skill, b.skill))
  return {
    completedAt: latest.completedAt,
    scorePercent: SkillSignalRules.percent(latest.correctCount, latest.questionCount),
    strongSkills: signals.filter((s) => s.signal === 'Strong').map((s) => s.skill),
    focusSkills: signals.filter((s) => s.signal === 'NeedsPractice').map((s) => s.skill),
  }
}
