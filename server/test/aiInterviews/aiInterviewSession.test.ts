import { describe, expect, it } from 'vitest'
import { AiInterviewSessionRules } from '../../src/domain/entities/aiInterviewSession.js'
import { DomainRuleError } from '../../src/domain/domainRuleError.js'
import type { InterviewStage } from '../../src/domain/enums.js'
import { AiInterviewRubric } from '../../src/domain/rules/aiInterviewRubric.js'
import { answerQuestion, askQuestion, complete, type SessionState } from '../../src/application/features/aiInterviews/aiInterviewSession.js'

const Now = new Date(Date.UTC(2026, 10, 22, 9))

export const newSession = (stage: InterviewStage = 'SoftSkills', focusSkills = ''): SessionState => ({
  id: null, studentId: 1, stage, targetRole: 'Quality Assurance', focusSkills, status: 'InProgress', consentedAt: Now, startedAt: Now,
  completedAt: null, feedbackSummary: null, strengths: null, improvements: null, turns: [], scores: [],
})
const fullScores = (stage: InterviewStage, score = 4) => AiInterviewRubric.criteriaFor(stage).map((criterion) => ({ criterion, score, comment: 'ok' }))

describe('ai interview session', () => {
  it('questions and answers alternate', () => {
    const s = newSession()
    askQuestion(s, 'Q1', Now)
    expect(AiInterviewSessionRules.awaitingAnswer(s)).toBe(true)
    expect(() => askQuestion(s, 'Q2', Now)).toThrow(DomainRuleError)
    answerQuestion(s, 'A1', Now)
    expect(AiInterviewSessionRules.awaitingInterviewer(s)).toBe(true)
    expect(() => answerQuestion(s, 'A again', Now)).toThrow(DomainRuleError)
    expect(s.turns.map((t) => t.order)).toEqual([1, 2])
  })
  it('cannot ask more than the session allows', () => {
    const s = newSession()
    for (let i = 0; i < AiInterviewRubric.QuestionsPerSession; i++) { askQuestion(s, `Q${i}`, Now); answerQuestion(s, `A${i}`, Now) }
    expect(AiInterviewSessionRules.hasAskedAllQuestions(s)).toBe(true)
    expect(() => askQuestion(s, 'one more', Now)).toThrow(DomainRuleError)
  })
  it('completing needs an answer', () => {
    const s = newSession()
    askQuestion(s, 'Q1', Now)
    expect(() => complete(s, 'x', [], [], fullScores(s.stage), Now)).toThrow(DomainRuleError)
  })
  it('completing needs every rubric criterion exactly', () => {
    const s = newSession('Technical')
    askQuestion(s, 'Q1', Now)
    answerQuestion(s, 'A1', Now)
    expect(() => complete(s, 'x', [], [], fullScores(s.stage).slice(1), Now)).toThrow(DomainRuleError)
    expect(() => complete(s, 'x', [], [], fullScores('SoftSkills'), Now)).toThrow(DomainRuleError)
    expect(s.status).toBe('InProgress')
  })
  it('completing stores feedback, clamps scores and locks the session', () => {
    const s = newSession()
    askQuestion(s, 'Q1', Now)
    answerQuestion(s, 'A1', Now)
    const scores = fullScores(s.stage)
    scores[0] = { ...scores[0], score: 11, comment: 'too high' }
    scores[1] = { ...scores[1], score: -2, comment: 'too low' }
    complete(s, 'Summary', ['Good'], ['Better'], scores, Now)
    expect(s.status).toBe('Completed')
    expect(s.completedAt).toEqual(Now)
    expect(s.scores.find((x) => x.criterion === scores[0].criterion)!.score).toBe(AiInterviewRubric.MaxScore)
    expect(s.scores.find((x) => x.criterion === scores[1].criterion)!.score).toBe(AiInterviewRubric.MinScore)
    expect(AiInterviewSessionRules.awaitingAnswer(s)).toBe(false)
    expect(() => askQuestion(s, 'Q2', Now)).toThrow(DomainRuleError)
  })
})
