import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { InterviewReportDto } from './interviewDtos.js'
import { buildInterviewReport } from './interviewReport.js'

/** The signed-in student's own interview report. */
export async function getInterviewReport(ctx: AppContext): Promise<InterviewReportDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  return buildInterviewReport(ctx.db, student, ctx.clock.utcNow())
}
