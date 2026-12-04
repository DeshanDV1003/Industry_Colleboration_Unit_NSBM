import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { MyApplicationDto } from './careerCenterDtos.js'

/** The student's applications with their current status, most recently updated first. */
export async function getMyApplications(ctx: AppContext): Promise<MyApplicationDto[]> {
  const student = await currentStudent(ctx.db, ctx.user)
  const rows = await ctx.db.internshipApplication.findMany({
    where: { studentId: student.id }, orderBy: { statusChangedAt: 'desc' },
    include: { vacancy: { select: { title: true, workMode: true, company: { select: { name: true } } } } },
  })
  return rows.map((a) => ({
    id: a.id, vacancyId: a.vacancyId, vacancyTitle: a.vacancy.title, companyName: a.vacancy.company.name, workMode: a.vacancy.workMode,
    status: a.status, submittedAt: a.submittedAt, statusChangedAt: a.statusChangedAt, matchPercentAtSubmission: a.matchPercentAtSubmission, coverNote: a.coverNote,
  }))
}
