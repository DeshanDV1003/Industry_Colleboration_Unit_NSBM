import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { AiInterviewDto } from './aiInterviewDtos.js'
import { loadOwnSession, toDto } from './aiInterviewSession.js'

/** One of the student's own practice interviews, with the conversation and any feedback. */
export async function getAiInterview(ctx: AppContext, sessionId: number): Promise<AiInterviewDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  return toDto(await loadOwnSession(ctx.db, sessionId, student.id))
}
