import type { AppContext } from '../../common/interfaces.js'
import { compareText } from '../../../shared/text.js'

export interface ReportOptionDto { id: number; name: string }
export interface ReportCohortDto { programme: string; academicYear: number }
/** Filter choices for the report forms. */
export interface ReportOptionsDto { venues: ReportOptionDto[]; cohorts: ReportCohortDto[]; events: ReportOptionDto[] }

export async function getReportOptions(ctx: AppContext): Promise<ReportOptionsDto> {
  const venues = (await ctx.db.venue.findMany({ select: { id: true, code: true, name: true } }))
    .sort((a, b) => compareText(a.code, b.code)).map((v) => ({ id: v.id, name: `${v.code} · ${v.name}` }))
  const cohorts = (await ctx.db.student.findMany({ distinct: ['programme', 'academicYear'], select: { programme: true, academicYear: true } }))
    .sort((a, b) => compareText(a.programme, b.programme) || a.academicYear - b.academicYear)
  const events = (await ctx.db.industryEvent.findMany({ where: { status: 'Approved' }, orderBy: { startDate: 'desc' }, select: { id: true, title: true } }))
    .map((e) => ({ id: e.id, name: e.title }))
  return { venues, cohorts, events }
}
