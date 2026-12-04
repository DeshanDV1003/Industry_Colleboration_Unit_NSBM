import { describe, expect, it } from 'vitest'
import { AiInterviewRubric } from '../../src/domain/rules/aiInterviewRubric.js'
import { advance, completeWithFeedback } from '../../src/application/features/aiInterviews/aiInterviewConductor.js'
import { answerQuestion } from '../../src/application/features/aiInterviews/aiInterviewSession.js'
import { newSession } from './aiInterviewSession.test.js'
import { contextWith, FakeAiInterviewer } from './fakeAiInterviewer.js'

const Now = new Date(Date.UTC(2026, 10, 22, 9))

describe('ai interview conductor', () => {
  it('opening question is asked with the session brief', async () => {
    const ai = new FakeAiInterviewer()
    const session = newSession('Technical', 'C#, SQL , Git')
    await advance(contextWith(ai, Now), session)
    expect(ai.questionCalls).toHaveLength(1)
    const { brief, transcript } = ai.questionCalls[0]
    expect(transcript).toEqual([])
    expect(brief.questionNumber).toBe(1)
    expect(brief.focusSkills).toEqual(['C#', 'SQL', 'Git'])
    expect(brief.criteria).toEqual(AiInterviewRubric.criteriaFor('Technical'))
    expect(session.turns.map((t) => t.text)).toEqual(['Question 1?'])
  })
  it('full interview asks every question then completes with feedback', async () => {
    const ai = new FakeAiInterviewer()
    const ctx = contextWith(ai, Now)
    const session = newSession('Technical')
    await advance(ctx, session)
    for (let i = 1; i <= AiInterviewRubric.QuestionsPerSession; i++) {
      answerQuestion(session, `Answer ${i}`, Now)
      await advance(ctx, session)
    }
    expect(ai.questionCalls).toHaveLength(AiInterviewRubric.QuestionsPerSession)
    expect(ai.questionCalls.at(-1)!.brief.questionNumber).toBe(AiInterviewRubric.QuestionsPerSession)
    expect(ai.evaluationCalls).toHaveLength(1)
    expect(ai.evaluationCalls[0]).toHaveLength(AiInterviewRubric.QuestionsPerSession * 2)
    expect(ai.evaluationCalls[0].at(-1)!.speaker).toBe('Student')
    expect(session.status).toBe('Completed')
    expect(session.strengths).toBe('Clear examples')
    expect(Math.max(...session.scores.map((s) => s.score))).toBe(AiInterviewRubric.MaxScore)
  })
  it('finishing early evaluates the answers so far', async () => {
    const ai = new FakeAiInterviewer()
    const ctx = contextWith(ai, Now)
    const session = newSession('Technical')
    await advance(ctx, session)
    answerQuestion(session, 'Only answer', Now)
    await advance(ctx, session)
    await completeWithFeedback(ctx, session)
    expect(ai.evaluationCalls).toHaveLength(1)
    expect(ai.evaluationCalls[0]).toHaveLength(3)
    expect(session.status).toBe('Completed')
  })
})
