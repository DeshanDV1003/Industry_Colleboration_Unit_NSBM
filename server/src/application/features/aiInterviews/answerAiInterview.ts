import { AiInterviewRubric } from '../../../domain/rules/aiInterviewRubric.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { advance } from './aiInterviewConductor.js'
import type { AiInterviewDto } from './aiInterviewDtos.js'
import { answerQuestion, loadOwnSession, saveSession, toDto } from './aiInterviewSession.js'

export interface AnswerAiInterviewCommand { sessionId: number; answer: string | null }

const validate = validator<AnswerAiInterviewCommand>((r) => {
  r.rule('SessionId', (x) => x.sessionId).greaterThan(0)
  r.rule('Answer', (x) => x.answer).notEmpty().withMessage('Write or say an answer first.').maximumLength(AiInterviewRubric.MaxAnswerLength)
})

/**
 * Saves the student's answer, then asks the AI for the next question (or the feedback after the last one).
 * The answer is saved first, so if the AI fails the student can continue without retyping it.
 */
export async function answerAiInterview(ctx: AppContext, command: AnswerAiInterviewCommand): Promise<AiInterviewDto> {
  await validate(command)
  const student = await currentStudent(ctx.db, ctx.user)
  const session = await loadOwnSession(ctx.db, command.sessionId, student.id)
  answerQuestion(session, command.answer!.trim(), ctx.clock.utcNow())
  await saveSession(ctx.db, session)
  await advance(ctx, session)
  await saveSession(ctx.db, session)
  return toDto(session)
}
