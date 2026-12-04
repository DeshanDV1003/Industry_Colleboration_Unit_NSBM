import type { Prisma } from '@prisma/client'
import { canBeEdited, canBeReviewed } from '../../../domain/entities/partnerContent.js'
import type { Db } from '../../common/interfaces.js'
import { skillRefs } from '../../common/skillRef.js'
import type { IndustryTaskDto, IndustryTaskListItemDto } from './industryTaskDtos.js'

export async function taskListItems(db: Db, where: Prisma.IndustryTaskWhereInput, orderBy: Prisma.IndustryTaskOrderByWithRelationInput): Promise<IndustryTaskListItemDto[]> {
  const rows = await db.industryTask.findMany({
    where, orderBy, include: { company: { select: { name: true } }, careerPath: { select: { name: true } }, _count: { select: { attempts: true } } },
  })
  return rows.map((t) => ({
    id: t.id, title: t.title, companyName: t.company.name, careerPathName: t.careerPath.name, level: t.level, situation: t.situation,
    status: t.status, createdAt: t.createdAt, reviewedAt: t.reviewedAt, reviewNote: t.reviewNote, attemptCount: t._count.attempts,
  }))
}

export async function taskDetail(db: Db, id: number): Promise<IndustryTaskDto | null> {
  const t = await db.industryTask.findUnique({
    where: { id },
    include: { company: true, careerPath: true, skills: { include: { skill: true } }, checks: { orderBy: { sortOrder: 'asc' } }, knowledgeQuestions: { orderBy: { sortOrder: 'asc' } } },
  })
  if (!t) return null
  return {
    id: t.id, title: t.title, summary: t.summary, instructions: t.instructions, careerPathId: t.careerPathId, careerPathName: t.careerPath.name,
    level: t.level, situation: t.situation, estimatedMinutes: t.estimatedMinutes, starterLanguage: t.starterLanguage, starterCode: t.starterCode,
    companyName: t.company.name, status: t.status, createdAt: t.createdAt, reviewedAt: t.reviewedAt, reviewedBy: t.reviewedBy, reviewNote: t.reviewNote,
    canBeEdited: canBeEdited(t), canBeReviewed: canBeReviewed(t),
    skills: skillRefs(t.skills.map((s) => ({ ...s, isRequired: true })), true),
    checks: t.checks.map((c) => ({ id: c.id, description: c.description, pattern: c.pattern, shouldMatch: c.shouldMatch, hint: c.hint })),
    knowledgeQuestions: t.knowledgeQuestions.map((q) => ({ id: q.id, prompt: q.prompt })),
  }
}
