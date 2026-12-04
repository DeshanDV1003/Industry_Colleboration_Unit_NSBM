import { DomainRuleError } from '../domainRuleError.js'
import type { AiTurnSpeaker, InterviewStage } from '../enums.js'
import { AiInterviewRubric } from '../rules/aiInterviewRubric.js'

export interface TurnFacts {
  order: number
  speaker: AiTurnSpeaker | string
  text: string
}

export interface SessionFacts {
  stage: InterviewStage | string
  status: string
  turns: readonly TurnFacts[]
}

const lastSpeaker = (s: SessionFacts) => [...s.turns].sort((a, b) => a.order - b.order).at(-1)?.speaker

/**
 * A practice interview with the AI interviewer. Private to the student: lecturers and companies never see it.
 * Turns alternate interviewer → student; the session ends after the last answer or when the student finishes early.
 */
export const AiInterviewSessionRules = {
  questionCount: (s: SessionFacts) => s.turns.filter((t) => t.speaker === 'Interviewer').length,
  answerCount: (s: SessionFacts) => s.turns.filter((t) => t.speaker === 'Student').length,
  awaitingAnswer: (s: SessionFacts) => s.status === 'InProgress' && lastSpeaker(s) === 'Interviewer',
  /** The last message is an answer and the interviewer has not replied yet (for example after a service error). */
  awaitingInterviewer: (s: SessionFacts) => s.status === 'InProgress' && lastSpeaker(s) === 'Student',
  hasAskedAllQuestions: (s: SessionFacts) => AiInterviewSessionRules.questionCount(s) >= AiInterviewRubric.QuestionsPerSession,

  /** Checks a question may be asked now and returns the new turn's order. */
  ensureCanAsk(s: SessionFacts): number {
    ensureInProgress(s)
    if (this.awaitingAnswer(s)) throw new DomainRuleError('The current question has not been answered yet.')
    if (this.hasAskedAllQuestions(s)) throw new DomainRuleError('All questions for this session have been asked.')
    return s.turns.length + 1
  },

  ensureCanAnswer(s: SessionFacts): number {
    ensureInProgress(s)
    if (!this.awaitingAnswer(s)) throw new DomainRuleError('There is no open question to answer.')
    return s.turns.length + 1
  },

  /** Checks the AI's feedback can complete the session: at least one answer, and exactly one score per rubric criterion. */
  completion(s: SessionFacts, scores: readonly { criterion: string; score: number; comment: string }[]) {
    ensureInProgress(s)
    if (this.answerCount(s) === 0) throw new DomainRuleError('Answer at least one question before finishing.')
    const criteria = AiInterviewRubric.criteriaFor(s.stage as InterviewStage)
    if (scores.length !== criteria.length || !criteria.every((c) => scores.some((x) => x.criterion === c)))
      throw new DomainRuleError('The feedback did not cover every rubric criterion.')
    return scores.map((x) => ({
      criterion: x.criterion,
      score: Math.min(AiInterviewRubric.MaxScore, Math.max(AiInterviewRubric.MinScore, Math.trunc(x.score))),
      comment: x.comment,
    }))
  },
}

function ensureInProgress(s: SessionFacts): void {
  if (s.status !== 'InProgress') throw new DomainRuleError('This practice interview has already finished.')
}
