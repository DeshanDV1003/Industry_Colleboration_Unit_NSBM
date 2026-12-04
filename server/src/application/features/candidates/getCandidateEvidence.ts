import { sortByText } from '../../../shared/text.js'
import { currentPartner } from '../../common/currentProfile.js'
import { ForbiddenError, NotFoundError } from '../../common/errors.js'
import { loadStudentEvidence, StudentEvidence } from '../../common/evidence.js'
import type { AppContext } from '../../common/interfaces.js'
import type { CandidateEvidenceDto } from './candidateDtos.js'

/** Compares a candidate with one of the company's vacancies. Allowed only when the student applied or opted in to sharing. */
export async function getCandidateEvidence(ctx: AppContext, studentId: number, vacancyId: number): Promise<CandidateEvidenceDto> {
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  const vacancy = await db.vacancy.findFirst({
    where: { id: vacancyId, companyId: partner.companyId },
    include: { skills: { select: { skillId: true, isRequired: true, skill: { select: { name: true } } } } },
  })
  if (!vacancy) throw NotFoundError.for('Vacancy', vacancyId)
  const student = await db.student.findUnique({ where: { id: studentId }, include: { careerPath: { select: { name: true } } } })
  if (!student) throw NotFoundError.for('Student', studentId)
  const application = await db.internshipApplication.findFirst({ where: { vacancyId, studentId } })
  if (!application && !student.shareProfileWithPartners) throw new ForbiddenError('This student has not applied to the vacancy or shared their profile.')
  const evidence = await loadStudentEvidence(db, student.id)
  const skills = sortByText(vacancy.skills, (s) => s.skill.name)
  const required = evidence.describe(skills.filter((s) => s.isRequired).map((s) => ({ id: s.skillId, name: s.skill.name })))
  const preferred = evidence.describe(skills.filter((s) => !s.isRequired).map((s) => ({ id: s.skillId, name: s.skill.name })))
  return {
    studentId: student.id, studentName: `${student.firstName} ${student.lastName}`, studentNo: student.studentNo, programme: student.programme,
    careerPathName: student.careerPath?.name ?? null, vacancyId, vacancyTitle: vacancy.title, matchPercent: StudentEvidence.matchPercent(required),
    required, preferred, applicationId: application?.id ?? null, applicationStatus: application?.status ?? null, coverNote: application?.coverNote ?? null,
  }
}
