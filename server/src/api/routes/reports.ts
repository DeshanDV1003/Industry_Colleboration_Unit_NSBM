import type { FastifyInstance, FastifyRequest } from 'fastify'
import { ApplicationStatus } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppContext } from '../../application/common/interfaces.js'
import { reportTableWire, type ReportTable } from '../../application/common/reports/reportTable.js'
import type { AppServices } from '../composition.js'
import { endpoint, FileResult } from '../http/endpoint.js'
import { QueryReader } from '../http/binding.js'
import { getReportOptions } from '../../application/features/reports/getReportOptions.js'
import { getHallTimetableReport } from '../../application/features/reports/getHallTimetableReport.js'
import { getEventAttendanceReport } from '../../application/features/reports/getEventAttendanceReport.js'
import { getApplicationsReport } from '../../application/features/reports/getApplicationsReport.js'
import { getStudentParticipationReport } from '../../application/features/reports/getStudentParticipationReport.js'

/** A missing date binds to the earliest date, as the former API's non-nullable query dates did. */
const MinDate = new Date('0001-01-01T00:00:00Z')
const query = (req: FastifyRequest) => new QueryReader(req.query as Record<string, unknown>)

/** format=xlsx answers an Excel file; anything else the table as JSON, for the preview and printing. */
async function respond(ctx: AppContext, table: ReportTable, format: string | null) {
  if (format?.toLowerCase() !== 'xlsx') return reportTableWire(table)
  return new FileResult(await ctx.reports.writeExcel(table, ctx.clock.utcNow()))
}

/** Reports. The Unit admin sees every report; the registrar the hall timetable; lecturers student participation. */
export function reportRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, { method: 'GET', url: '/reports/options', access: [Roles.Admin, Roles.Registrar, Roles.Lecturer], handler: (ctx) => getReportOptions(ctx) })
  endpoint(app, s, {
    method: 'GET', url: '/reports/hall-timetable', access: [Roles.Admin, Roles.Registrar],
    handler: async (ctx, req) => {
      const q = query(req)
      const input = q.done({ from: q.date('from') ?? MinDate, to: q.date('to') ?? MinDate, venueId: q.int('venueId'), programme: q.str('programme'), academicYear: q.int('academicYear') })
      return respond(ctx, await getHallTimetableReport(ctx, input), q.str('format'))
    },
  })
  endpoint(app, s, {
    method: 'GET', url: '/reports/event-attendance', access: [Roles.Admin],
    handler: async (ctx, req) => { const q = query(req); const id = q.done(q.int('eventId')); return respond(ctx, await getEventAttendanceReport(ctx, id), q.str('format')) },
  })
  endpoint(app, s, {
    method: 'GET', url: '/reports/applications', access: [Roles.Admin],
    handler: async (ctx, req) => {
      const q = query(req)
      const input = q.done({ from: q.date('from') ?? MinDate, to: q.date('to') ?? MinDate, status: q.enum('status', ApplicationStatus) })
      return respond(ctx, await getApplicationsReport(ctx, input), q.str('format'))
    },
  })
  endpoint(app, s, {
    method: 'GET', url: '/reports/student-participation', access: [Roles.Admin, Roles.Lecturer],
    handler: async (ctx, req) => {
      const q = query(req)
      const input = q.done({ programme: q.str('programme'), academicYear: q.int('academicYear') })
      return respond(ctx, await getStudentParticipationReport(ctx, input), q.str('format'))
    },
  })
}
