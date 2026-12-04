import type { AiInterviewBrief, AiInterviewer, AiInterviewEvaluation, AiTranscriptLine, AppContext } from '../../src/application/common/interfaces.js'

/** Stands in for Claude: records what it was asked and replies predictably. */
export class FakeAiInterviewer implements AiInterviewer {
  readonly isAvailable = true
  readonly questionCalls: { brief: AiInterviewBrief; transcript: AiTranscriptLine[] }[] = []
  readonly evaluationCalls: AiTranscriptLine[][] = []

  async nextQuestion(brief: AiInterviewBrief, transcript: readonly AiTranscriptLine[]): Promise<string> {
    this.questionCalls.push({ brief, transcript: [...transcript] })
    return `  Question ${brief.questionNumber}?  `
  }

  async evaluate(brief: AiInterviewBrief, transcript: readonly AiTranscriptLine[]): Promise<AiInterviewEvaluation> {
    this.evaluationCalls.push([...transcript])
    return {
      summary: 'Solid answers.', strengths: [' Clear examples ', ''], improvements: ['Quantify results'],
      scores: brief.criteria.map((criterion, i) => ({ criterion, score: i === 0 ? 9 : 3, comment: 'Comment.' })),
    }
  }
}

/** The parts of a request context the AI conductor uses. */
export const contextWith = (ai: AiInterviewer, now: Date) => ({ ai, clock: { utcNow: () => now } }) as unknown as AppContext
