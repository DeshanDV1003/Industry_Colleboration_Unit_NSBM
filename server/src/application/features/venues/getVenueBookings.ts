import { dateOnlyOf, daysBetween, formatDateOnly, formatTimeOnly } from '../../../shared/dates.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { VenueBookingDto } from './venueDtos.js'

export interface GetVenueBookingsQuery { from: Date; to: Date; venueId: number | null }

export const MaxRangeDays = 62

const validate = validator<GetVenueBookingsQuery>((r) => {
  r.rule('To', (x) => x.to)
    .greaterThanOrEqualTo((x) => x.from).withMessage('The end date cannot be before the start date.')
    .must((to, x) => daysBetween(x.from, to) <= MaxRangeDays).withMessage(`Show at most ${MaxRangeDays} days at a time.`)
})

/** The allocations in a date range, optionally for one venue, in time order. */
export async function getVenueBookings(ctx: AppContext, query: GetVenueBookingsQuery): Promise<VenueBookingDto[]> {
  await validate(query)
  const today = dateOnlyOf(ctx.clock.utcNow())
  const bookings = await ctx.db.venueBooking.findMany({
    where: { date: { gte: query.from, lte: query.to }, ...(query.venueId !== null ? { venueId: query.venueId } : {}) },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }, { venue: { code: 'asc' } }],
    include: { venue: { select: { code: true, name: true } } },
  })
  return bookings.map((b) => ({
    id: b.id, venueId: b.venueId, venueCode: b.venue.code, venueName: b.venue.name, purpose: b.purpose, title: b.title,
    date: formatDateOnly(b.date), startTime: formatTimeOnly(b.startTime), endTime: formatTimeOnly(b.endTime),
    programme: b.programme, academicYear: b.academicYear, industryEventId: b.industryEventId, calendarEventId: b.calendarEventId,
    attendees: b.attendees, note: b.note, bookedByName: b.bookedByName, isPast: b.date < today,
  }))
}
