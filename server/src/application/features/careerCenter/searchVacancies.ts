import type { Prisma } from '@prisma/client'
import type { WorkMode } from '../../../domain/enums.js'
import { formatDateOnly } from '../../../shared/dates.js'
import { sortByText } from '../../../shared/text.js'
import { currentStudent } from '../../common/currentProfile.js'
import { loadStudentEvidence, StudentEvidence } from '../../common/evidence.js'
import type { AppContext } from '../../common/interfaces.js'
import type { VacancyMatchDto } from './careerCenterDtos.js'
import { openVacancies } from './openVacancies.js'

export interface SearchVacanciesQuery { careerPathId: number | null; workMode: WorkMode | null; search: string | null }

/** Open vacancies filtered by role, work mode and text, each with a rule-based match against the student's profile. */
export async function searchVacancies(ctx: AppContext, query: SearchVacanciesQuery): Promise<VacancyMatchDto[]> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const where: Prisma.VacancyWhereInput = { ...openVacancies(ctx.clock) }
  if (query.careerPathId !== null) where.careerPathId = query.careerPathId
  if (query.workMode) where.workMode = query.workMode
  const term = query.search?.trim()
  if (term) {
    const contains = { contains: term, mode: 'insensitive' as const }
    where.OR = [{ title: contains }, { company: { name: contains } }, { location: contains }]
  }
  const rows = await db.vacancy.findMany({
    where, orderBy: { closingDate: 'asc' },
    include: {
      company: { select: { name: true } }, careerPath: { select: { name: true } },
      skills: { select: { skillId: true, isRequired: true, skill: { select: { name: true } } } },
      applications: { where: { studentId: student.id }, select: { status: true } },
    },
  })
  const evidence = await loadStudentEvidence(db, student.id)
  return rows.map((v) => {
    const skills = sortByText(v.skills, (s) => s.skill.name)
    const required = evidence.describe(skills.filter((s) => s.isRequired).map((s) => ({ id: s.skillId, name: s.skill.name })))
    const preferred = evidence.describe(skills.filter((s) => !s.isRequired).map((s) => ({ id: s.skillId, name: s.skill.name })))
    return {
      id: v.id, title: v.title, description: v.description, companyName: v.company.name, careerPathName: v.careerPath.name, workMode: v.workMode,
      location: v.location, durationMonths: v.durationMonths, closingDate: formatDateOnly(v.closingDate), matchPercent: StudentEvidence.matchPercent(required),
      required, preferred, myApplicationStatus: v.applications[0]?.status ?? null,
    }
  })
}
