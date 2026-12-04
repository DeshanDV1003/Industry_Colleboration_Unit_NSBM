import { AiInterviewSessionRules } from '../../../domain/entities/aiInterviewSession.js'
import { AiInterviewRubric } from '../../../domain/rules/aiInterviewRubric.js'
import type { AiInterviewBrief, AiTranscriptLine, AppContext } from '../../common/interfaces.js'
import { askQuestion, complete, type SessionState } from './aiInterviewSession.js'

/**
 * Moves a session forward with the AI: asks the next question, or scores the session once every question is
 * answered. Shared by start, answer, continue and finish so the rules live in one place.
 */
export async function advance(ctx: AppContext, session: SessionState): Promise<void> {
  if (AiInterviewSessionRules.hasAskedAllQuestions(session) && !AiInterviewSessionRules.awaitingAnswer(session)) {
    await completeWithFeedback(ctx, session)
    return
  }
  const question = await ctx.ai.nextQuestion(briefFor(session), transcript(session))
  askQuestion(session, question.trim(), ctx.clock.utcNow())
}

export async function completeWithFeedback(ctx: AppContext, session: SessionState): Promise<void> {
  const evaluation = await ctx.ai.evaluate(briefFor(session), transcript(session))
  const clean = (items: string[]) => items.map((x) => x.trim()).filter((x) => x.length > 0)
  complete(session, evaluation.summary.trim(), clean(evaluation.strengths), clean(evaluation.improvements),
    evaluation.scores.map((x) => ({ criterion: x.criterion, score: x.score, comment: x.comment.trim() })), ctx.clock.utcNow())
}

const briefFor = (s: SessionState): AiInterviewBrief => ({
  stage: s.stage,
  targetRole: s.targetRole,
  focusSkills: s.focusSkills.split(',').map((x) => x.trim()).filter((x) => x.length > 0),
  criteria: AiInterviewRubric.criteriaFor(s.stage),
  questionNumber: AiInterviewSessionRules.questionCount(s) + 1,
  totalQuestions: AiInterviewRubric.QuestionsPerSession,
})

const transcript = (s: SessionState): AiTranscriptLine[] =>
  [...s.turns].sort((a, b) => a.order - b.order).map((t) => ({ speaker: t.speaker, text: t.text }))
