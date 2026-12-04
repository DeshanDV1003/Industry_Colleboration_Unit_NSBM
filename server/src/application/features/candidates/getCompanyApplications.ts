import { currentPartner } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { CompanyApplicationDto } from './candidateDtos.js'

/** Applications to the partner company's vacancies, optionally for one vacancy, newest first. */
export async function getCompanyApplications(ctx: AppContext, vacancyId: number | null): Promise<CompanyApplicationDto[]> {
  const partner = await currentPartner(ctx.db, ctx.user)
  const rows = await ctx.db.internshipApplication.findMany({
    where: { vacancy: { companyId: partner.companyId }, ...(vacancyId !== null ? { vacancyId } : {}) },
    orderBy: { submittedAt: 'desc' },
    include: { vacancy: { select: { title: true } }, student: { select: { firstName: true, lastName: true, studentNo: true, programme: true } } },
  })
  return rows.map((a) => ({
    id: a.id, vacancyId: a.vacancyId, vacancyTitle: a.vacancy.title, studentId: a.studentId, studentName: `${a.student.firstName} ${a.student.lastName}`,
    studentNo: a.student.studentNo, programme: a.student.programme, status: a.status, submittedAt: a.submittedAt,
    matchPercentAtSubmission: a.matchPercentAtSubmission, coverNote: a.coverNote,
  }))
}
