import { venueDisplayName } from '../../../domain/rules/venueBookingRules.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentRegistrar } from '../../common/currentProfile.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { VenueInput } from './venueDtos.js'
import { venueData, venueInputRules } from './venueInputRules.js'

const validate = validator<{ venue: VenueInput | null }>((r) => {
  r.rule('Venue', (x) => x.venue).notNull()
  r.child('Venue', (x) => x.venue, venueInputRules)
})

/**
 * Edits a venue or takes it out of use. Existing bookings stay; a smaller capacity cannot strand upcoming
 * bookings that would no longer fit.
 */
export async function updateVenue(ctx: AppContext, id: number, input: VenueInput | null): Promise<void> {
  await validate({ venue: input })
  const db = ctx.db
  await currentRegistrar(db, ctx.user)
  const venue = await db.venue.findUnique({ where: { id } })
  if (!venue) throw NotFoundError.for('Venue', id)
  const data = venueData(input!)
  if (await db.venue.findFirst({ where: { id: { not: id }, code: data.code } })) throw new BusinessRuleError(`A venue with code ${data.code} already exists.`)
  const today = dateOnlyOf(ctx.clock.utcNow())
  const largest = await db.venueBooking.aggregate({ where: { venueId: id, date: { gte: today } }, _max: { attendees: true } })
  const largestUpcoming = largest._max.attendees
  if (largestUpcoming !== null && largestUpcoming > data.capacity)
    throw new BusinessRuleError(`An upcoming booking expects ${largestUpcoming} people. Move it before lowering the capacity.`)
  const updated = await db.venue.update({ where: { id }, data })
  await ctx.audit.record('Halls', AuditActions.VenueUpdated,
    `Updated the venue ${venueDisplayName(updated)} (${updated.capacity} seats, ${updated.isActive ? 'open' : 'closed'})`, 'Venue', String(id))
}
