import { venueDisplayName } from '../../../domain/rules/venueBookingRules.js'
import { clock, dateOnlyOf, formatWeekdayDate } from '../../../shared/dates.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentRegistrar } from '../../common/currentProfile.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { bookingRecipients, notifyAll } from './venueBookingRecipients.js'

/** Frees a hall and tells everyone who was told about it. Past bookings are kept as a record. */
export async function cancelVenueBooking(ctx: AppContext, id: number): Promise<void> {
  const db = ctx.db
  await currentRegistrar(db, ctx.user)
  const booking = await db.venueBooking.findUnique({ where: { id }, include: { venue: true } })
  if (!booking) throw NotFoundError.for('Booking', id)
  const now = ctx.clock.utcNow()
  if (booking.date < dateOnlyOf(now)) throw new BusinessRuleError('Past bookings are kept as a record and cannot be cancelled.')
  const name = venueDisplayName(booking.venue)
  const when = `${formatWeekdayDate(booking.date)}, ${clock(booking.startTime)}–${clock(booking.endTime)}`
  await notifyAll(db, await bookingRecipients(db, booking, ctx.user.userId), 'HallBookingCancelled',
    `Hall booking cancelled: ${booking.title}`, `${name} is no longer booked on ${when}.`, now)
  await ctx.audit.record('Halls', AuditActions.HallCancelled, `Cancelled ${name} for ${booking.title} on ${when}`, 'Venue', String(booking.venueId))
  await db.venueBooking.delete({ where: { id } })
}
