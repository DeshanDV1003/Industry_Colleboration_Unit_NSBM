import { compareText } from '../../../shared/text.js'
import type { AppContext } from '../../common/interfaces.js'
import { col, dateCell, type ReportTable } from '../../common/reports/reportTable.js'
import { dateOnlyOf } from '../../../shared/dates.js'

const Columns = [
  col('Event'), col('Host company'), col('Starts', 'Date'), col('Student no.'), col('Student'), col('Programme'),
  col('Team'), col('Registered', 'Date'), col('Attended'), col('Certificate code'),
]

/** Who registered for approved partner events, who attended and which certificates were issued; one event or all. */
export async function getEventAttendanceReport(ctx: AppContext, eventId: number | null): Promise<ReportTable> {
  const registrations = (await ctx.db.eventRegistration.findMany({
    where: { ...(eventId !== null ? { eventId } : {}), event: { status: 'Approved' } },
    select: {
      registeredAt: true, attended: true, certificateCode: true, team: { select: { name: true } },
      event: { select: { title: true, startDate: true, company: { select: { name: true } } } },
      student: { select: { studentNo: true, firstName: true, lastName: true, programme: true } },
    },
  })).map((r) => ({ ...r, studentName: `${r.student.firstName} ${r.student.lastName}` }))
    .sort((a, b) => a.event.startDate.getTime() - b.event.startDate.getTime() || compareText(a.event.title, b.event.title) || compareText(a.studentName, b.studentName))
  const rows = registrations.map((r) => [
    r.event.title, r.event.company.name, dateCell(r.event.startDate), r.student.studentNo, r.studentName, r.student.programme,
    r.team?.name ?? null, dateCell(dateOnlyOf(r.registeredAt)), r.attended, r.certificateCode,
  ])
  const scope = eventId !== null
    ? (await ctx.db.industryEvent.findUnique({ where: { id: eventId }, select: { title: true } }))?.title ?? 'Unknown event'
    : 'All approved partner events'
  const attended = registrations.filter((r) => r.attended).length
  return { title: 'Event attendance', subtitle: `${scope} · ${registrations.length} registered, ${attended} attended`, columns: Columns, rows, fileStem: 'event-attendance' }
}
