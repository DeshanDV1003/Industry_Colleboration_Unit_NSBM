import { dateOnlyOf } from '../../../shared/dates.js'
import type { AppContext } from '../../common/interfaces.js'
import type { VenueDto } from './venueDtos.js'

/** Every venue with how many upcoming bookings it has. Active venues first. */
export async function getVenues(ctx: AppContext): Promise<VenueDto[]> {
  const today = dateOnlyOf(ctx.clock.utcNow())
  const venues = await ctx.db.venue.findMany({
    orderBy: [{ isActive: 'desc' }, { code: 'asc' }],
    include: { _count: { select: { bookings: { where: { date: { gte: today } } } } } },
  })
  return venues.map((v) => ({
    id: v.id, code: v.code, name: v.name, building: v.building, type: v.type, capacity: v.capacity,
    facilities: v.facilities, isActive: v.isActive, upcomingBookings: v._count.bookings,
  }))
}
