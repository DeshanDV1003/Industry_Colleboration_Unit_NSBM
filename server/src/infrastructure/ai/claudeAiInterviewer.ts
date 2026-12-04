import Anthropic from '@anthropic-ai/sdk'
import type { AiInterviewBrief, AiInterviewer, AiInterviewEvaluation, AiTranscriptLine } from '../../application/common/interfaces.js'
import { AiServiceUnavailableError } from '../../application/common/errors.js'
import type { Settings } from '../../config/settings.js'
import type { Logger } from '../logger.js'
import { EvaluatorSystem, InterviewerSystem, evaluationRequest, feedbackSchema, kickoff, progressNote } from './aiInterviewPrompts.js'

type BetaMessage = Anthropic.Beta.BetaMessage

/**
 * The AI practice interviewer, backed by Claude. Only the typed interview text is sent; never audio or video.
 * Uses the beta Messages endpoint so a policy refusal is re-served by Anthropic's server-side fallback.
 */
export class ClaudeAiInterviewer implements AiInterviewer {
  private readonly client: Anthropic | null

  constructor(private readonly settings: Settings['anthropic'], private readonly logger: Logger) {
    this.client = settings.apiKey ? new Anthropic({ apiKey: settings.apiKey }) : null
  }

  get isAvailable(): boolean {
    return this.client !== null
  }

  async nextQuestion(brief: AiInterviewBrief, transcript: readonly AiTranscriptLine[]): Promise<string> {
    const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: kickoff(brief) }]
    transcript.forEach((line, i) => {
      if (line.speaker === 'Interviewer') {
        messages.push({ role: 'assistant', content: line.text })
        return
      }
      // The progress note rides on the newest answer only, as its own text block after the student's words.
      const isLatest = i === transcript.length - 1
      messages.push({
        role: 'user',
        content: isLatest ? [{ type: 'text', text: line.text }, { type: 'text', text: progressNote(brief) }] : line.text,
      })
    })
    const response = await this.send({
      model: this.settings.model,
      max_tokens: this.settings.questionMaxTokens,
      system: InterviewerSystem,
      messages,
      output_config: { effort: 'low' },
    })
    const text = textOf(response)
    if (text.length === 0) throw new AiServiceUnavailableError('The AI interviewer did not reply. Please try again.')
    return text
  }

  async evaluate(brief: AiInterviewBrief, transcript: readonly AiTranscriptLine[]): Promise<AiInterviewEvaluation> {
    const response = await this.send({
      model: this.settings.model,
      max_tokens: this.settings.feedbackMaxTokens,
      system: EvaluatorSystem,
      messages: [{ role: 'user', content: evaluationRequest(brief, transcript) }],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: feedbackSchema(brief.criteria) } },
    })
    try {
      const feedback = JSON.parse(textOf(response)) as AiInterviewEvaluation
      if (!feedback || !Array.isArray(feedback.scores)) throw new Error('Empty feedback.')
      return {
        summary: String(feedback.summary ?? ''),
        strengths: (feedback.strengths ?? []).map(String),
        improvements: (feedback.improvements ?? []).map(String),
        scores: feedback.scores.map((s) => ({ criterion: String(s.criterion), score: Number(s.score), comment: String(s.comment) })),
      }
    } catch (error) {
      this.logger.warn({ err: error, stopReason: response.stop_reason }, 'AI interview feedback could not be parsed.')
      throw new AiServiceUnavailableError('The AI feedback could not be read. Please try finishing again.', { cause: error })
    }
  }

  private async send(params: Record<string, unknown>): Promise<BetaMessage> {
    if (!this.client) throw new AiServiceUnavailableError('The AI interviewer is not set up yet.')
    let response: BetaMessage
    try {
      response = (await this.client.beta.messages.create({
        ...params,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      } as unknown as Anthropic.Beta.MessageCreateParamsNonStreaming)) as BetaMessage
    } catch (error) {
      if (error instanceof Anthropic.RateLimitError) {
        this.logger.warn({ err: error }, 'AI interviewer rate limited.')
        throw new AiServiceUnavailableError('The AI interviewer is busy right now. Please try again in a minute.', { cause: error })
      }
      if (error instanceof Anthropic.InternalServerError) {
        this.logger.warn({ err: error }, 'AI service error.')
        throw new AiServiceUnavailableError('The AI service had a problem. Please try again.', { cause: error })
      }
      if (error instanceof Anthropic.APIConnectionError) {
        this.logger.warn({ err: error }, 'Could not reach the AI service.')
        throw new AiServiceUnavailableError('Could not reach the AI service. Check the connection and try again.', { cause: error })
      }
      if (error instanceof Anthropic.APIError) {
        // 4xx other than rate limits means a configuration problem (bad key, model name), not something to retry.
        this.logger.error({ err: error }, 'AI interviewer request was rejected.')
        throw new AiServiceUnavailableError('The AI interviewer is not configured correctly. Please tell the Industry Collaboration Unit.', { cause: error })
      }
      throw error
    }
    if (response.stop_reason === 'refusal') throw new AiServiceUnavailableError('The AI could not continue with that answer. Try rephrasing it.')
    return response
  }
}

const textOf = (response: BetaMessage) =>
  response.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim()
