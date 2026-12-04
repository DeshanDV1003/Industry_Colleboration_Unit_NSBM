import { SkillSignalRules } from '../../../domain/rules/skillSignalRules.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'

export interface RoadmapStepDto {
  id: number; order: number; stage: string; title: string; description: string; outcome: string | null
  skillName: string | null; isCompleted: boolean; completedAt: Date | null
}
/** The student's roadmap. careerPathId is null until a path is chosen. */
export interface RoadmapDto {
  careerPathId: number | null; careerPathName: string | null; completedCount: number; totalCount: number; progressPercent: number; steps: RoadmapStepDto[]
}

/** Steps from beginner to advanced for the student's chosen path, with how far they have come. */
export async function getMyRoadmap(ctx: AppContext): Promise<RoadmapDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = student.careerPathId
  if (pathId === null) return { careerPathId: null, careerPathName: null, completedCount: 0, totalCount: 0, progressPercent: 0, steps: [] }
  const path = await db.careerPath.findUniqueOrThrow({ where: { id: pathId }, select: { name: true } })
  const completions = new Map((await db.roadmapStepCompletion.findMany({ where: { studentId: student.id, roadmapStep: { careerPathId: pathId } } }))
    .map((c) => [c.roadmapStepId, c.completedAt]))
  const steps = await db.roadmapStep.findMany({ where: { careerPathId: pathId }, orderBy: { sortOrder: 'asc' }, include: { skill: { select: { name: true } } } })
  const dtos = steps.map((s) => ({
    id: s.id, order: s.sortOrder, stage: s.stage, title: s.title, description: s.description, outcome: s.outcome,
    skillName: s.skill?.name ?? null, isCompleted: completions.has(s.id), completedAt: completions.get(s.id) ?? null,
  }))
  const completed = dtos.filter((s) => s.isCompleted).length
  return { careerPathId: pathId, careerPathName: path.name, completedCount: completed, totalCount: dtos.length, progressPercent: SkillSignalRules.percent(completed, dtos.length), steps: dtos }
}
