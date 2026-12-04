import { addDays, dayName } from '../../../shared/dates.js'
import { compareText } from '../../../shared/text.js'
import type { AppContext } from '../../common/interfaces.js'
import { col, dateCell, timeCell, type ReportTable } from '../../common/reports/reportTable.js'
import { ReportText } from '../../common/reports/reportText.js'
import { validator } from '../../common/validation.js'

export interface HallTimetableReportQuery { from: Date; to: Date; venueId: number | null; programme: string | null; academicYear: number | null }

export const MaxRangeDays = 186

const validate = validator<HallTimetableReportQuery>((r) => {
  r.rule('To', (x) => x.to)
    .greaterThanOrEqualTo((x) => x.from).withMessage('The end date cannot be before the start date.')
    .must((to, x) => Math.round((to.getTime() - x.from.getTime()) / 86_400_000) <= MaxRangeDays).withMessage('Report on at most six months at a time.')
  r.rule('AcademicYear', (x) => x.academicYear).notNull().when((x) => !!x.programme).withMessage("Choose the cohort's year.")
})

const Columns = [
  col('Date', 'Date'), col('Day'), col('From', 'Time'), col('To', 'Time'), col('Venue'), col('Building'), col('Purpose'), col('Title'),
  col('Cohort'), col('Attendees', 'Number'), col('Allocated by'),
]

/** Hall allocations in a date range, optionally for one venue or one cohort: the timetable to print or share. */
export async function getHallTimetableReport(ctx: AppContext, query: HallTimetableReportQuery): Promise<ReportTable> {
  await validate(query)
  const cohortOnly = !!query.programme
  const bookings = (await ctx.db.venueBooking.findMany({
    where: {
      date: { gte: query.from, lt: addDays(query.to, 1) },
      ...(query.venueId !== null ? { venueId: query.venueId } : {}),
      ...(cohortOnly ? { programme: query.programme, academicYear: query.academicYear } : {}),
    },
    include: { venue: { select: { code: true, name: true, building: true } } },
  })).sort((a, b) => a.date.getTime() - b.date.getTime() || a.startTime.getTime() - b.startTime.getTime() || compareText(a.venue.code, b.venue.code))
  const rows = bookings.map((b) => [
    dateCell(b.date), dayName(b.date), timeCell(b.startTime), timeCell(b.endTime), `${b.venue.code} · ${b.venue.name}`, b.venue.building,
    ReportText.humanize(b.purpose), b.title, b.purpose === 'Lecture' ? `${b.programme} · Year ${b.academicYear}` : null, b.attendees, b.bookedByName,
  ])
  const scope = [ReportText.range(query.from, query.to)]
  if (query.venueId !== null) {
    const venue = await ctx.db.venue.findUnique({ where: { id: query.venueId }, select: { code: true, name: true } })
    scope.push(venue ? `${venue.code} · ${venue.name}` : 'Unknown venue')
  }
  if (cohortOnly) scope.push(`${query.programme} · Year ${query.academicYear}`)
  return { title: 'Hall timetable', subtitle: scope.join(' · '), columns: Columns, rows, fileStem: 'hall-timetable' }
}
