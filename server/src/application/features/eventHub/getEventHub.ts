import { addDays, dateOnlyOf } from '../../../shared/dates.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { EventCardDto } from './eventHubDtos.js'
import { toCard } from './eventHubMapping.js'

const RecentPastDays = 60

/**
 * Approved events for students: everything upcoming, recent past events, and any past event the
 * student took part in. Upcoming events come first, soonest first.
 */
export async function getEventHub(ctx: AppContext): Promise<EventCardDto[]> {
  const student = await currentStudent(ctx.db, ctx.user)
  const today = dateOnlyOf(ctx.clock.utcNow())
  const recent = addDays(today, -RecentPastDays)
  const events = await ctx.db.industryEvent.findMany({
    where: { status: 'Approved', OR: [{ endDate: { gte: recent } }, { registrations: { some: { studentId: student.id } } }] },
    include: { company: { select: { name: true } }, registrations: true },
    orderBy: { id: 'asc' },
  })
  const key = (c: EventCardDto) => { const d = Date.parse(c.startDate); return c.hasEnded ? -d : d }
  return events.map((e) => toCard(e, student.id, today))
    .sort((a, b) => Number(a.hasEnded) - Number(b.hasEnded) || key(a) - key(b))
}
