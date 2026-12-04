import { VenueBookingRules, venueDisplayName, type VenueFacts } from '../../../domain/rules/venueBookingRules.js'
import { addDays, clock, dateOnlyOf, formatDayMonthYear, formatWeekdayDate } from '../../../shared/dates.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentRegistrar, fullName } from '../../common/currentProfile.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { bookingRecipients, notifyAll } from './venueBookingRecipients.js'
import type { VenueBookingInput } from './venueDtos.js'
import { venueBookingInputRules } from './venueInputRules.js'

interface Subject { title: string; attendees: number; from?: Date; to?: Date }

const validate = validator<{ booking: VenueBookingInput | null }>((r) => {
  r.rule('Booking', (x) => x.booking).notNull()
  r.child('Booking', (x) => x.booking, venueBookingInputRules)
})

/**
 * The registrar allocates a venue to a cohort's lecture (optionally every week) or to an event. Every
 * occurrence is checked for clashes before anything is saved, and the people affected are notified.
 */
export async function createVenueBooking(ctx: AppContext, booking: VenueBookingInput | null): Promise<{ ids: number[] }> {
  await validate({ booking })
  const input = booking!
  const db = ctx.db
  const registrar = await currentRegistrar(db, ctx.user)
  const venue = await db.venue.findUnique({ where: { id: input.venueId } })
  if (!venue) throw NotFoundError.for('Venue', input.venueId)
  const now = ctx.clock.utcNow()
  const date = input.date!
  if (date < dateOnlyOf(now)) throw new BusinessRuleError('Choose today or a later date.')
  const subject = await resolveSubject(db, input)
  const dates = Array.from({ length: input.repeatWeeks }, (_, week) => addDays(date, 7 * week))
  if (subject.from && subject.to && dates.some((d) => d < subject.from! || d > subject.to!))
    throw new BusinessRuleError(`The event runs from ${formatDayMonthYear(subject.from)} to ${formatDayMonthYear(subject.to)}; book a date in that range.`)
  const rows = dates.map((d) => ({
    venueId: venue.id, purpose: input.purpose!, title: subject.title, date: d, startTime: input.startTime!, endTime: input.endTime!,
    programme: input.programme?.trim() ?? null, academicYear: input.academicYear, industryEventId: input.industryEventId,
    calendarEventId: input.calendarEventId, attendees: subject.attendees,
    note: input.note?.trim() ? input.note.trim() : null, bookedByName: fullName(registrar),
  }))
  await ensureNoClashes(db, venue, rows)
  const ids: number[] = []
  for (const row of rows) ids.push((await db.venueBooking.create({ data: row, select: { id: true } })).id)
  const first = rows[0]
  const when = `${formatWeekdayDate(first.date)}, ${clock(first.startTime)}–${clock(first.endTime)}`
  const repeat = rows.length > 1 ? ` Repeats weekly for ${rows.length} weeks.` : ''
  const name = venueDisplayName(venue)
  await notifyAll(db, await bookingRecipients(db, first, ctx.user.userId), 'HallAssigned',
    `Hall assigned: ${first.title}`, `${name} (${venue.building}), ${when}.${repeat}`, now)
  await ctx.audit.record('Halls', AuditActions.HallAllocated, `Allocated ${name} for ${first.title}, ${when}.${repeat}`, 'Venue', String(venue.id))
  return { ids }
}

const titleOr = (input: VenueBookingInput, fallback: string) => (input.title?.trim() ? input.title.trim() : fallback)

async function resolveSubject(db: Db, input: VenueBookingInput): Promise<Subject> {
  const expected = input.expectedAttendees ?? 0
  if (input.purpose === 'Lecture') {
    const programme = input.programme!.trim()
    const cohortSize = await db.student.count({ where: { programme, academicYear: input.academicYear! } })
    if (cohortSize === 0) throw new BusinessRuleError(`No students are enrolled in ${programme}, year ${input.academicYear}.`)
    return { title: input.title!.trim(), attendees: Math.max(cohortSize, expected) }
  }
  if (input.purpose === 'IndustryEvent') {
    const hosted = await db.industryEvent.findUnique({ where: { id: input.industryEventId! } })
    if (!hosted) throw NotFoundError.for('Event', input.industryEventId!)
    if (hosted.status !== 'Approved') throw new BusinessRuleError('Only approved partner events can be given a hall.')
    return { title: titleOr(input, hosted.title), attendees: Math.max(hosted.capacity, expected), from: hosted.startDate, to: hosted.endDate }
  }
  const planned = await db.calendarEvent.findUnique({ where: { id: input.calendarEventId! } })
  if (!planned) throw NotFoundError.for('Calendar event', input.calendarEventId!)
  return { title: titleOr(input, planned.title), attendees: expected, from: planned.startDate, to: planned.endDate }
}

type NewBooking = { purpose: string; title: string; date: Date; startTime: Date; endTime: Date; attendees: number; programme: string | null; academicYear: number | null }

async function ensureNoClashes(db: Db, venue: VenueFacts & { id: number }, bookings: NewBooking[]): Promise<void> {
  const dates = bookings.map((b) => b.date)
  const venueBookings = await db.venueBooking.findMany({ where: { venueId: venue.id, date: { in: dates } } })
  const first = bookings[0]
  const cohortLectures = first.purpose === 'Lecture'
    ? await db.venueBooking.findMany({ where: { purpose: 'Lecture', programme: first.programme, academicYear: first.academicYear, date: { in: dates } } })
    : []
  for (const booking of bookings) {
    const candidate = { ...booking, id: 0 }
    VenueBookingRules.ensureBookable(venue, candidate, venueBookings)
    if (booking.purpose === 'Lecture') VenueBookingRules.ensureCohortFree(candidate, cohortLectures)
  }
}
