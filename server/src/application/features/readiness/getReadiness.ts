import { currentStudent } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import { loadStudentEvidence, StudentEvidence, type SkillEvidenceDto } from '../../common/evidence.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import { sortByText } from '../../../shared/text.js'

/**
 * A student's profile compared with a target: their career path (core vs supporting skills) or one vacancy
 * (required vs preferred skills). targetName is null when no path has been chosen yet.
 */
export interface ReadinessDto {
  targetName: string | null; companyName: string | null; vacancyId: number | null; matchPercent: number
  required: SkillEvidenceDto[]; preferred: SkillEvidenceDto[]
}

interface Target { name: string; company: string | null; skills: { id: number; name: string; required: boolean }[] }

/** Compares the student's skills with their career path, or with one approved vacancy when given. */
export async function getReadiness(ctx: AppContext, vacancyId: number | null): Promise<ReadinessDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  const target = vacancyId !== null ? await loadVacancy(ctx.db, vacancyId)
    : student.careerPathId !== null ? await loadCareerPath(ctx.db, student.careerPathId) : null
  if (!target) return { targetName: null, companyName: null, vacancyId: null, matchPercent: 0, required: [], preferred: [] }
  const evidence = await loadStudentEvidence(ctx.db, student.id)
  const required = evidence.describe(target.skills.filter((s) => s.required))
  const preferred = evidence.describe(target.skills.filter((s) => !s.required))
  return { targetName: target.name, companyName: target.company, vacancyId, matchPercent: StudentEvidence.matchPercent(required), required, preferred }
}

async function loadVacancy(db: Db, vacancyId: number): Promise<Target> {
  const vacancy = await db.vacancy.findFirst({
    where: { id: vacancyId, status: 'Approved' },
    include: { company: { select: { name: true } }, skills: { include: { skill: { select: { name: true } } } } },
  })
  if (!vacancy) throw NotFoundError.for('Vacancy', vacancyId)
  return {
    name: vacancy.title, company: vacancy.company.name,
    skills: sortByText(vacancy.skills, (s) => s.skill.name).map((s) => ({ id: s.skillId, name: s.skill.name, required: s.isRequired })),
  }
}

async function loadCareerPath(db: Db, pathId: number): Promise<Target> {
  const path = await db.careerPath.findUniqueOrThrow({ where: { id: pathId }, include: { skills: { include: { skill: { select: { name: true } } } } } })
  return {
    name: path.name, company: null,
    skills: sortByText(path.skills, (s) => s.skill.name).map((s) => ({ id: s.skillId, name: s.skill.name, required: s.importance === 'Core' })),
  }
}
