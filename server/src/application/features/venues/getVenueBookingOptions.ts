import { dateOnlyOf, formatDateOnly } from '../../../shared/dates.js'
import type { AppContext } from '../../common/interfaces.js'
import type { VenueBookingOptionsDto } from './venueDtos.js'

/** The cohorts and the upcoming approved partner events and Unit events a hall can be allocated to. */
export async function getVenueBookingOptions(ctx: AppContext): Promise<VenueBookingOptionsDto> {
  const db = ctx.db
  const today = dateOnlyOf(ctx.clock.utcNow())
  const cohorts = await db.student.groupBy({
    by: ['programme', 'academicYear'], _count: { _all: true }, orderBy: [{ programme: 'asc' }, { academicYear: 'asc' }],
  })
  const industryEvents = await db.industryEvent.findMany({
    where: { status: 'Approved', endDate: { gte: today } }, orderBy: { startDate: 'asc' },
    include: { company: { select: { name: true } }, _count: { select: { venueBookings: true } } },
  })
  const unitEvents = await db.calendarEvent.findMany({
    where: { endDate: { gte: today } }, orderBy: { startDate: 'asc' },
    include: { _count: { select: { venueBookings: true } } },
  })
  return {
    cohorts: cohorts.map((c) => ({ programme: c.programme, academicYear: c.academicYear, studentCount: c._count._all })),
    industryEvents: industryEvents.map((e) => ({
      id: e.id, title: e.title, host: e.company.name, startDate: formatDateOnly(e.startDate), endDate: formatDateOnly(e.endDate),
      capacity: e.capacity, hasHall: e._count.venueBookings > 0,
    })),
    unitEvents: unitEvents.map((e) => ({
      id: e.id, title: e.title, host: null, startDate: formatDateOnly(e.startDate), endDate: formatDateOnly(e.endDate),
      capacity: null, hasHall: e._count.venueBookings > 0,
    })),
  }
}
