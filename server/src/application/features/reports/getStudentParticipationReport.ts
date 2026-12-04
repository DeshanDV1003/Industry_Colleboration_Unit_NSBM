import { compareText } from '../../../shared/text.js'
import type { AppContext } from '../../common/interfaces.js'
import { col, type ReportTable } from '../../common/reports/reportTable.js'

export interface StudentParticipationReportQuery { programme: string | null; academicYear: number | null }

const Columns = [
  col('Student no.'), col('Student'), col('Programme'), col('Year', 'Number'), col('Career path'),
  col('Baseline taken'), col('Roadmap steps done', 'Number'), col('Roadmap steps', 'Number'),
  col('Tasks tried', 'Number'), col('Events attended', 'Number'), col('Badges', 'Number'), col('Applications', 'Number'),
]

const countBy = (items: readonly { studentId: number }[]) => {
  const map = new Map<number, number>()
  for (const i of items) map.set(i.studentId, (map.get(i.studentId) ?? 0) + 1)
  return map
}

/**
 * What each student has taken part in, as counts, for planning support. Students are listed by number,
 * never ranked or scored: the platform's responsible-use rules forbid automatic ranking.
 */
export async function getStudentParticipationReport(ctx: AppContext, query: StudentParticipationReportQuery): Promise<ReportTable> {
  const db = ctx.db
  const students = (await db.student.findMany({
    where: { ...(query.programme ? { programme: query.programme } : {}), ...(query.academicYear !== null ? { academicYear: query.academicYear } : {}) },
    select: { id: true, studentNo: true, firstName: true, lastName: true, programme: true, academicYear: true, careerPathId: true, careerPath: { select: { name: true } } },
  })).sort((a, b) => compareText(a.studentNo, b.studentNo))
  const ids = students.map((s) => s.id)
  const baselines = await db.baselineAttempt.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, careerPathId: true } })
  const completions = await db.roadmapStepCompletion.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, roadmapStep: { select: { careerPathId: true } } } })
  const stepTotals = new Map((await db.roadmapStep.groupBy({ by: ['careerPathId'], _count: { _all: true } })).map((g) => [g.careerPathId, g._count._all]))
  const tasks = countBy(await db.taskAttempt.findMany({ where: { studentId: { in: ids } }, distinct: ['studentId', 'taskId'], select: { studentId: true } }))
  const events = countBy(await db.eventRegistration.findMany({ where: { studentId: { in: ids }, attended: true }, select: { studentId: true } }))
  const badges = countBy(await db.skillBadge.findMany({ where: { studentId: { in: ids }, status: 'Approved' }, select: { studentId: true } }))
  const applications = countBy(await db.internshipApplication.findMany({ where: { studentId: { in: ids } }, select: { studentId: true } }))

  const rows = students.map((s) => [
    s.studentNo, `${s.firstName} ${s.lastName}`, s.programme, s.academicYear, s.careerPath?.name ?? 'Not chosen',
    s.careerPathId !== null && baselines.some((b) => b.studentId === s.id && b.careerPathId === s.careerPathId),
    s.careerPathId === null ? 0 : completions.filter((c) => c.studentId === s.id && c.roadmapStep.careerPathId === s.careerPathId).length,
    s.careerPathId === null ? 0 : stepTotals.get(s.careerPathId) ?? 0,
    tasks.get(s.id) ?? 0, events.get(s.id) ?? 0, badges.get(s.id) ?? 0, applications.get(s.id) ?? 0,
  ])
  const scope = !query.programme ? 'All students' : query.programme + (query.academicYear !== null ? ` · Year ${query.academicYear}` : '')
  return {
    title: 'Student participation', subtitle: `${scope} · ${rows.length} students · counts for planning support, not a ranking`,
    columns: Columns, rows, fileStem: 'student-participation',
  }
}
