import type { AiInterviewStatus, InterviewStage } from '../../../domain/enums.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { AiInterviewSummaryDto } from './aiInterviewDtos.js'
import { roundOneDecimal } from './aiInterviewSession.js'

/** The student's practice interviews, newest first, so they can see their progress over time. */
export async function getMyAiInterviews(ctx: AppContext): Promise<AiInterviewSummaryDto[]> {
  const student = await currentStudent(ctx.db, ctx.user)
  const sessions = await ctx.db.aiInterviewSession.findMany({
    where: { studentId: student.id }, orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
    include: { turns: { where: { speaker: 'Student' }, select: { id: true } }, scores: { select: { score: true } } },
  })
  return sessions.map((s) => ({
    id: s.id, stage: s.stage as InterviewStage, targetRole: s.targetRole, status: s.status as AiInterviewStatus, startedAt: s.startedAt,
    completedAt: s.completedAt, answerCount: s.turns.length,
    averageScore: s.scores.length > 0 ? roundOneDecimal(s.scores.reduce((sum, x) => sum + x.score, 0) / s.scores.length) : null,
  }))
}
