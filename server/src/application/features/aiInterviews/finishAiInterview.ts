import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { completeWithFeedback } from './aiInterviewConductor.js'
import type { AiInterviewDto } from './aiInterviewDtos.js'
import { loadOwnSession, saveSession, toDto } from './aiInterviewSession.js'

/** Ends the interview early and gets feedback on the answers given so far (at least one). */
export async function finishAiInterview(ctx: AppContext, sessionId: number): Promise<AiInterviewDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  const session = await loadOwnSession(ctx.db, sessionId, student.id)
  await completeWithFeedback(ctx, session)
  await saveSession(ctx.db, session)
  return toDto(session)
}
