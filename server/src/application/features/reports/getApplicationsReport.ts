import { ApplicationStatus } from '../../../domain/enums.js'
import { addDays, dateOnlyOf } from '../../../shared/dates.js'
import type { AppContext } from '../../common/interfaces.js'
import { col, dateCell, type ReportTable } from '../../common/reports/reportTable.js'
import { ReportText } from '../../common/reports/reportText.js'
import { validator } from '../../common/validation.js'

export interface ApplicationsReportQuery { from: Date; to: Date; status: ApplicationStatus | null }

const validate = validator<ApplicationsReportQuery>((r) => {
  r.rule('To', (x) => x.to).greaterThanOrEqualTo((x) => x.from).withMessage('The end date cannot be before the start date.')
  r.rule('Status', (x) => x.status).isInEnum(ApplicationStatus)
})

const Columns = [
  col('Submitted', 'Date'), col('Company'), col('Vacancy'), col('Career path'), col('Student no.'), col('Student'),
  col('Programme'), col('Skill overlap', 'Percent'), col('Status'), col('Status changed', 'Date'),
]

/** Internship applications submitted in a date range, optionally one status, with where each one stands. */
export async function getApplicationsReport(ctx: AppContext, query: ApplicationsReportQuery): Promise<ReportTable> {
  await validate(query)
  const applications = await ctx.db.internshipApplication.findMany({
    where: { submittedAt: { gte: query.from, lt: addDays(query.to, 1) }, ...(query.status ? { status: query.status } : {}) },
    orderBy: { submittedAt: 'desc' },
    select: {
      submittedAt: true, matchPercentAtSubmission: true, status: true, statusChangedAt: true,
      vacancy: { select: { title: true, company: { select: { name: true } }, careerPath: { select: { name: true } } } },
      student: { select: { studentNo: true, firstName: true, lastName: true, programme: true } },
    },
  })
  const rows = applications.map((a) => [
    dateCell(dateOnlyOf(a.submittedAt)), a.vacancy.company.name, a.vacancy.title, a.vacancy.careerPath.name, a.student.studentNo,
    `${a.student.firstName} ${a.student.lastName}`, a.student.programme, a.matchPercentAtSubmission, ReportText.humanize(a.status), dateCell(dateOnlyOf(a.statusChangedAt)),
  ])
  const scope = ReportText.range(query.from, query.to) + (query.status ? ` · ${ReportText.humanize(query.status)} only` : '')
  return {
    title: 'Internship applications',
    subtitle: `${scope} · ${rows.length} applications · skill overlap is a practice signal, not a hiring prediction`,
    columns: Columns, rows, fileStem: 'internship-applications',
  }
}
