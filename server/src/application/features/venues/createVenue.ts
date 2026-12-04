import { venueDisplayName } from '../../../domain/rules/venueBookingRules.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentRegistrar } from '../../common/currentProfile.js'
import { BusinessRuleError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { VenueInput } from './venueDtos.js'
import { venueData, venueInputRules } from './venueInputRules.js'

const validate = validator<{ venue: VenueInput | null }>((r) => {
  r.rule('Venue', (x) => x.venue).notNull()
  r.child('Venue', (x) => x.venue, venueInputRules)
})

/** The registrar adds a hall, lab or auditorium to the list of bookable venues. */
export async function createVenue(ctx: AppContext, input: VenueInput | null): Promise<{ id: number }> {
  await validate({ venue: input })
  await currentRegistrar(ctx.db, ctx.user)
  const data = venueData(input!)
  if (await ctx.db.venue.findUnique({ where: { code: data.code } })) throw new BusinessRuleError(`A venue with code ${data.code} already exists.`)
  const venue = await ctx.db.venue.create({ data })
  await ctx.audit.record('Halls', AuditActions.VenueCreated, `Added the venue ${venueDisplayName(venue)} (${venue.capacity} seats)`, 'Venue', String(venue.id))
  return { id: venue.id }
}
