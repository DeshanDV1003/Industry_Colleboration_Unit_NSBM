import { AiInterviewSessionRules } from '../../../domain/entities/aiInterviewSession.js'
import { currentStudent } from '../../common/currentProfile.js'
import { BusinessRuleError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { advance } from './aiInterviewConductor.js'
import type { AiInterviewDto } from './aiInterviewDtos.js'
import { loadOwnSession, saveSession, toDto } from './aiInterviewSession.js'

/** Retries the AI's reply after a saved answer, when the earlier attempt hit a service error. */
export async function continueAiInterview(ctx: AppContext, sessionId: number): Promise<AiInterviewDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  const session = await loadOwnSession(ctx.db, sessionId, student.id)
  if (!AiInterviewSessionRules.awaitingInterviewer(session)) throw new BusinessRuleError('This interview is not waiting for the AI.')
  await advance(ctx, session)
  await saveSession(ctx.db, session)
  return toDto(session)
}
