import type { Prisma } from '@prisma/client'
import { canBeEdited, canBeReviewed } from '../../../domain/entities/partnerContent.js'
import { formatDateOnly } from '../../../shared/dates.js'
import type { Db } from '../../common/interfaces.js'
import { skillRefs } from '../../common/skillRef.js'
import type { VacancyDto, VacancyListItemDto } from './vacancyDtos.js'

export async function vacancyListItems(db: Db, where: Prisma.VacancyWhereInput, orderBy: Prisma.VacancyOrderByWithRelationInput): Promise<VacancyListItemDto[]> {
  const rows = await db.vacancy.findMany({
    where, orderBy, include: { company: { select: { name: true } }, careerPath: { select: { name: true } }, _count: { select: { applications: true } } },
  })
  return rows.map((v) => ({
    id: v.id, title: v.title, companyName: v.company.name, careerPathName: v.careerPath.name, workMode: v.workMode, location: v.location,
    closingDate: formatDateOnly(v.closingDate), status: v.status, createdAt: v.createdAt, reviewedAt: v.reviewedAt, reviewNote: v.reviewNote,
    applicationCount: v._count.applications,
  }))
}

export async function vacancyDetail(db: Db, id: number): Promise<VacancyDto | null> {
  const v = await db.vacancy.findUnique({ where: { id }, include: { company: true, careerPath: true, skills: { include: { skill: true } } } })
  if (!v) return null
  return {
    id: v.id, title: v.title, description: v.description, careerPathId: v.careerPathId, careerPathName: v.careerPath.name, workMode: v.workMode,
    location: v.location, durationMonths: v.durationMonths, closingDate: formatDateOnly(v.closingDate), companyName: v.company.name, status: v.status,
    createdAt: v.createdAt, reviewedAt: v.reviewedAt, reviewedBy: v.reviewedBy, reviewNote: v.reviewNote, canBeEdited: canBeEdited(v),
    canBeReviewed: canBeReviewed(v), requiredSkills: skillRefs(v.skills, true), preferredSkills: skillRefs(v.skills, false),
  }
}
