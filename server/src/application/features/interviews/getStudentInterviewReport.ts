import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { InterviewReportDto } from './interviewDtos.js'
import { buildInterviewReport } from './interviewReport.js'

/** A student's interview report for a lecturer, so they can give kind, useful feedback. */
export async function getStudentInterviewReport(ctx: AppContext, studentId: number): Promise<InterviewReportDto> {
  const student = await ctx.db.student.findUnique({ where: { id: studentId } })
  if (!student) throw NotFoundError.for('Student', studentId)
  return buildInterviewReport(ctx.db, student, ctx.clock.utcNow())
}
