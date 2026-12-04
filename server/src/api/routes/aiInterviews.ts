import type { FastifyInstance } from 'fastify'
import { InterviewStage } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import { getAiInterviewAvailability } from '../../application/features/aiInterviews/getAiInterviewAvailability.js'
import { getMyAiInterviews } from '../../application/features/aiInterviews/getMyAiInterviews.js'
import { getAiInterview } from '../../application/features/aiInterviews/getAiInterview.js'
import { startAiInterview } from '../../application/features/aiInterviews/startAiInterview.js'
import { answerAiInterview } from '../../application/features/aiInterviews/answerAiInterview.js'
import { continueAiInterview } from '../../application/features/aiInterviews/continueAiInterview.js'
import { finishAiInterview } from '../../application/features/aiInterviews/finishAiInterview.js'

/**
 * The student's private AI practice interviews. There is deliberately no lecturer or partner endpoint. The writes
 * wait on the AI service, so they do not hold a database transaction open; each save is complete on its own.
 */
export function aiInterviewRoutes(app: FastifyInstance, s: AppServices): void {
  const access = [Roles.Student]
  const base = '/me/ai-interviews'
  endpoint(app, s, { method: 'GET', url: `${base}/availability`, access, handler: async (ctx) => getAiInterviewAvailability(ctx) })
  endpoint(app, s, { method: 'GET', url: base, access, handler: (ctx) => getMyAiInterviews(ctx) })
  endpoint(app, s, { method: 'GET', url: `${base}/${int()}`, access, handler: (ctx, req) => getAiInterview(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'POST', url: base, access, transaction: false,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return startAiInterview(ctx, b.done({ stage: b.enum('stage', InterviewStage), consentToAiProcessing: b.bool('consentToAiProcessing') }))
    },
  })
  endpoint(app, s, {
    method: 'POST', url: `${base}/${int()}/answers`, access, transaction: false,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return answerAiInterview(ctx, b.done({ sessionId: idOf(req.params), answer: b.str('answer') })) },
  })
  endpoint(app, s, { method: 'POST', url: `${base}/${int()}/continue`, access, transaction: false, handler: (ctx, req) => continueAiInterview(ctx, idOf(req.params)) })
  endpoint(app, s, { method: 'POST', url: `${base}/${int()}/finish`, access, transaction: false, handler: (ctx, req) => finishAiInterview(ctx, idOf(req.params)) })
}
