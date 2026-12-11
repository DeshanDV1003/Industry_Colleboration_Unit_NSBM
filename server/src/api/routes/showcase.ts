import type { FastifyInstance } from 'fastify'
import { AnswerInputMode, InterviewStage, PartnerInterest } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader, QueryReader } from '../http/binding.js'
import { getShowcase } from '../../application/features/showcase/getShowcase.js'
import { submitPartnerEnquiry } from '../../application/features/showcase/submitPartnerEnquiry.js'
import { getPartnerEnquiries } from '../../application/features/showcase/getPartnerEnquiries.js'
import { markPartnerEnquiryHandled } from '../../application/features/showcase/markPartnerEnquiryHandled.js'
import { getInterviewSession } from '../../application/features/interviews/getInterviewSession.js'
import { submitInterviewAnswer } from '../../application/features/interviews/submitInterviewAnswer.js'
import { getInterviewReport } from '../../application/features/interviews/getInterviewReport.js'

/** The public homepage and partner enquiries, and interview practice. */
export function showcaseRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, { method: 'GET', url: '/showcase', access: 'anonymous', publicCacheSeconds: 60, handler: (ctx) => getShowcase(ctx) })
  endpoint(app, s, {
    method: 'POST', url: '/showcase/partner-enquiries', access: 'anonymous', status: 202, rateLimit: 'PublicForms',
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return submitPartnerEnquiry(ctx, b.done({
        organisationName: b.str('organisationName'), contactName: b.str('contactName'), email: b.str('email'), phone: b.str('phone'),
        interest: b.enum('interest', PartnerInterest), message: b.str('message'), website: b.str('website'),
      }))
    },
  })
  endpoint(app, s, { method: 'GET', url: '/partner-enquiries', access: [Roles.Admin], handler: (ctx) => getPartnerEnquiries(ctx) })
  endpoint(app, s, { method: 'POST', url: `/partner-enquiries/${int()}/handled`, access: [Roles.Admin], status: 204, handler: (ctx, req) => markPartnerEnquiryHandled(ctx, idOf(req.params)) })
  const student = [Roles.Student]
  endpoint(app, s, { method: 'GET', url: '/me/interviews/report', access: student, handler: (ctx) => getInterviewReport(ctx) })
  endpoint(app, s, {
    method: 'POST', url: '/me/interviews/answers', access: student,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return submitInterviewAnswer(ctx, b.done({ questionId: b.int('questionId'), text: b.str('text'), inputMode: b.enum('inputMode', AnswerInputMode) }))
    },
  })
  endpoint(app, s, {
    method: 'GET', url: '/me/interviews/:stage', access: student,
    handler: (ctx, req) => {
      const route = new QueryReader(req.params as Record<string, unknown>)
      const q = new QueryReader(req.query as Record<string, unknown>)
      const stage = route.enum('stage', InterviewStage)
      route.done(null)
      return getInterviewSession(ctx, stage!, q.done(q.int('careerPathId')))
    },
  })
}
