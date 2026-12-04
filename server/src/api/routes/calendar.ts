import type { FastifyInstance } from 'fastify'
import { CalendarAudience, CalendarEventType } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import type { CalendarEventInput } from '../../application/features/calendar/calendarDtos.js'
import { getMyCalendar } from '../../application/features/calendar/getMyCalendar.js'
import { getCalendarOptions } from '../../application/features/calendar/getCalendarOptions.js'
import { createCalendarEvent } from '../../application/features/calendar/createCalendarEvent.js'
import { updateCalendarEvent } from '../../application/features/calendar/updateCalendarEvent.js'
import { deleteCalendarEvent } from '../../application/features/calendar/deleteCalendarEvent.js'

const readEvent = (b: JsonReader): CalendarEventInput => ({
  title: b.str('title'), description: b.str('description'), type: b.enum('type', CalendarEventType), audience: b.enum('audience', CalendarAudience),
  startDate: b.date('startDate'), endDate: b.date('endDate'), location: b.str('location'), careerPathId: b.optInt('careerPathId'),
  industryTaskId: b.optInt('industryTaskId'), vacancyId: b.optInt('vacancyId'),
})

/** Every role reads its own view of the year; only the Unit admin plans events. */
export function calendarRoutes(app: FastifyInstance, s: AppServices): void {
  const admin = [Roles.Admin]
  endpoint(app, s, { method: 'GET', url: `/calendar/${int('year')}`, access: 'authenticated', handler: (ctx, req) => getMyCalendar(ctx, idOf(req.params, 'year')) })
  endpoint(app, s, { method: 'GET', url: '/calendar/options', access: admin, handler: (ctx) => getCalendarOptions(ctx) })
  endpoint(app, s, { method: 'POST', url: '/calendar/events', access: admin, handler: (ctx, req) => { const b = JsonReader.body(req.body); return createCalendarEvent(ctx, b.done(readEvent(b))) } })
  endpoint(app, s, {
    method: 'PUT', url: `/calendar/events/${int()}`, access: admin, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return updateCalendarEvent(ctx, idOf(req.params), b.done(readEvent(b))) },
  })
  endpoint(app, s, { method: 'DELETE', url: `/calendar/events/${int()}`, access: admin, status: 204, handler: (ctx, req) => deleteCalendarEvent(ctx, idOf(req.params)) })
}
