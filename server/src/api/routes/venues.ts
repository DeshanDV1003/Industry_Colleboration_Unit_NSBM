import type { FastifyInstance } from 'fastify'
import { VenueBookingPurpose, VenueType } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader, QueryReader } from '../http/binding.js'
import { getVenues } from '../../application/features/venues/getVenues.js'
import { getVenueBookings } from '../../application/features/venues/getVenueBookings.js'
import { getVenueBookingOptions } from '../../application/features/venues/getVenueBookingOptions.js'
import { createVenue } from '../../application/features/venues/createVenue.js'
import { updateVenue } from '../../application/features/venues/updateVenue.js'
import { createVenueBooking } from '../../application/features/venues/createVenueBooking.js'
import { cancelVenueBooking } from '../../application/features/venues/cancelVenueBooking.js'
import type { VenueBookingInput, VenueInput } from '../../application/features/venues/venueDtos.js'

const readVenue = (b: JsonReader): VenueInput => ({
  code: b.str('code'), name: b.str('name'), building: b.str('building'), type: b.enum('type', VenueType),
  capacity: b.int('capacity'), facilities: b.str('facilities'), isActive: b.bool('isActive'),
})

const readBooking = (b: JsonReader): VenueBookingInput => ({
  venueId: b.int('venueId'), purpose: b.enum('purpose', VenueBookingPurpose), title: b.str('title'), date: b.date('date'),
  startTime: b.time('startTime'), endTime: b.time('endTime'), programme: b.str('programme'), academicYear: b.optInt('academicYear'),
  industryEventId: b.optInt('industryEventId'), calendarEventId: b.optInt('calendarEventId'),
  expectedAttendees: b.optInt('expectedAttendees'), note: b.str('note'), repeatWeeks: b.optInt('repeatWeeks') ?? 1,
})

/** Venues and hall allocations. The Assistant Registrar manages them; Unit admins can follow them. */
export function venueRoutes(app: FastifyInstance, s: AppServices): void {
  const viewers = [Roles.Registrar, Roles.Admin]
  const registrar = [Roles.Registrar]
  endpoint(app, s, { method: 'GET', url: '/venues', access: viewers, handler: (ctx) => getVenues(ctx) })
  endpoint(app, s, {
    method: 'GET', url: '/venues/bookings', access: viewers,
    handler: (ctx, req) => {
      const q = new QueryReader(req.query as Record<string, unknown>)
      const from = q.date('from'), to = q.date('to'), venueId = q.int('venueId')
      const epoch = new Date(Date.UTC(1, 0, 1))
      return getVenueBookings(ctx, q.done({ from: from ?? epoch, to: to ?? epoch, venueId }))
    },
  })
  endpoint(app, s, { method: 'GET', url: '/venues/booking-options', access: registrar, handler: (ctx) => getVenueBookingOptions(ctx) })
  endpoint(app, s, {
    method: 'POST', url: '/venues', access: registrar,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return createVenue(ctx, b.done(readVenue(b))) },
  })
  endpoint(app, s, {
    method: 'PUT', url: `/venues/${int()}`, access: registrar, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return updateVenue(ctx, idOf(req.params), b.done(readVenue(b))) },
  })
  endpoint(app, s, {
    method: 'POST', url: '/venues/bookings', access: registrar,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return createVenueBooking(ctx, b.done(readBooking(b))) },
  })
  endpoint(app, s, { method: 'DELETE', url: `/venues/bookings/${int()}`, access: registrar, status: 204, handler: (ctx, req) => cancelVenueBooking(ctx, idOf(req.params)) })
}
