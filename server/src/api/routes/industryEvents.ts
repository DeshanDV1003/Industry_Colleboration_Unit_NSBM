import type { FastifyInstance } from 'fastify'
import { EventFormat } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import { MinDateOnly } from '../../shared/dates.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import { readReview } from '../http/reviewBody.js'
import type { IndustryEventInput } from '../../application/features/industryEvents/industryEventDtos.js'
import { getCompanyEvents } from '../../application/features/industryEvents/getCompanyEvents.js'
import { getEventReviewQueue } from '../../application/features/industryEvents/getEventReviewQueue.js'
import { getIndustryEvent } from '../../application/features/industryEvents/getIndustryEvent.js'
import { createIndustryEvent } from '../../application/features/industryEvents/createIndustryEvent.js'
import { updateIndustryEvent } from '../../application/features/industryEvents/updateIndustryEvent.js'
import { reviewIndustryEvent } from '../../application/features/industryEvents/reviewIndustryEvent.js'
import { getEventAttendance } from '../../application/features/industryEvents/getEventAttendance.js'
import { setAttendance } from '../../application/features/industryEvents/setAttendance.js'
import { issueCertificates } from '../../application/features/industryEvents/issueCertificates.js'

const readEvent = (b: JsonReader): IndustryEventInput => ({
  title: b.str('title'), description: b.str('description'), format: b.enum('format', EventFormat),
  startDate: b.date('startDate') ?? MinDateOnly, endDate: b.date('endDate') ?? MinDateOnly, location: b.str('location'),
  capacity: b.int('capacity'), registrationClosesOn: b.date('registrationClosesOn') ?? MinDateOnly,
  minTeamSize: b.optInt('minTeamSize'), maxTeamSize: b.optInt('maxTeamSize'),
})

/** Hosting (industry partners) and moderation (Unit admins) of industry events. */
export function industryEventRoutes(app: FastifyInstance, s: AppServices): void {
  const partner = [Roles.Industry]
  const admin = [Roles.Admin]
  endpoint(app, s, { method: 'GET', url: '/industry-events/mine', access: partner, handler: (ctx) => getCompanyEvents(ctx) })
  endpoint(app, s, { method: 'GET', url: '/industry-events/review-queue', access: admin, handler: (ctx) => getEventReviewQueue(ctx) })
  endpoint(app, s, { method: 'GET', url: `/industry-events/${int()}`, access: [Roles.Industry, Roles.Admin], handler: (ctx, req) => getIndustryEvent(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'POST', url: '/industry-events', access: partner, status: 201,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return createIndustryEvent(ctx, b.done(readEvent(b))) },
  })
  endpoint(app, s, {
    method: 'PUT', url: `/industry-events/${int()}`, access: partner, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return updateIndustryEvent(ctx, idOf(req.params), b.done(readEvent(b))) },
  })
  endpoint(app, s, {
    method: 'POST', url: `/industry-events/${int()}/review`, access: admin, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return reviewIndustryEvent(ctx, b.done(readReview(idOf(req.params), b))) },
  })
  endpoint(app, s, { method: 'GET', url: `/industry-events/${int()}/attendance`, access: partner, handler: (ctx, req) => getEventAttendance(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'PUT', url: `/industry-events/${int()}/attendance/${int('registrationId')}`, access: partner, status: 204,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return setAttendance(ctx, b.done({ eventId: idOf(req.params), registrationId: idOf(req.params, 'registrationId'), attended: b.bool('attended') }))
    },
  })
  endpoint(app, s, { method: 'POST', url: `/industry-events/${int()}/certificates`, access: partner, handler: (ctx, req) => issueCertificates(ctx, idOf(req.params)) })
}
