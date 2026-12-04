import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import { getEventHub } from '../../application/features/eventHub/getEventHub.js'
import { getEventForStudent } from '../../application/features/eventHub/getEventForStudent.js'
import { getMyCertificates } from '../../application/features/eventHub/getMyCertificates.js'
import { registerForEvent } from '../../application/features/eventHub/registerForEvent.js'
import { cancelEventRegistration } from '../../application/features/eventHub/cancelEventRegistration.js'
import { createEventTeam } from '../../application/features/eventHub/createEventTeam.js'
import { joinEventTeam } from '../../application/features/eventHub/joinEventTeam.js'
import { leaveEventTeam } from '../../application/features/eventHub/leaveEventTeam.js'

/** The student event hub: browse approved events, register, form teams, view certificates. */
export function eventHubRoutes(app: FastifyInstance, s: AppServices): void {
  const access = [Roles.Student]
  endpoint(app, s, { method: 'GET', url: '/events', access, handler: (ctx) => getEventHub(ctx) })
  endpoint(app, s, { method: 'GET', url: `/events/${int()}`, access, handler: (ctx, req) => getEventForStudent(ctx, idOf(req.params)) })
  endpoint(app, s, { method: 'GET', url: '/events/certificates', access, handler: (ctx) => getMyCertificates(ctx) })
  endpoint(app, s, { method: 'POST', url: `/events/${int()}/registration`, access, status: 204, handler: (ctx, req) => registerForEvent(ctx, idOf(req.params)) })
  endpoint(app, s, { method: 'DELETE', url: `/events/${int()}/registration`, access, status: 204, handler: (ctx, req) => cancelEventRegistration(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'POST', url: `/events/${int()}/teams`, access,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return createEventTeam(ctx, b.done({ eventId: idOf(req.params), name: b.str('name') })) },
  })
  endpoint(app, s, {
    method: 'POST', url: `/events/${int()}/teams/join`, access, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return joinEventTeam(ctx, b.done({ eventId: idOf(req.params), joinCode: b.str('joinCode') })) },
  })
  endpoint(app, s, { method: 'DELETE', url: `/events/${int()}/team`, access, status: 204, handler: (ctx, req) => leaveEventTeam(ctx, idOf(req.params)) })
}
