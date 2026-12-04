import { DomainRuleError } from '../domainRuleError.js'
import { clock, formatDayMonthYear, minutesOf, timeOnly } from '../../shared/dates.js'

export interface VenueFacts {
  code: string
  name: string
  capacity: number
  isActive: boolean
}

export interface BookingSlot {
  id: number
  title: string
  date: Date
  startTime: Date
  endTime: Date
  attendees?: number
}

export const venueDisplayName = (venue: Pick<VenueFacts, 'code' | 'name'>) => `${venue.code} · ${venue.name}`

/** Two slots clash when they share a day and their times overlap; one ending as the next starts is fine. */
export function clashesWith(booking: BookingSlot, date: Date, start: Date, end: Date): boolean {
  return booking.date.getTime() === date.getTime() && minutesOf(start) < minutesOf(booking.endTime) && minutesOf(booking.startTime) < minutesOf(end)
}

/** What makes an allocation valid: an active venue that seats everyone and is free for the slot. */
export const VenueBookingRules = {
  DayStarts: timeOnly(7, 0),
  DayEnds: timeOnly(21, 0),

  /** @param venueBookings The venue's other bookings, at least those on the candidate's day. */
  ensureBookable(venue: VenueFacts, candidate: BookingSlot & { attendees: number }, venueBookings: readonly BookingSlot[]): void {
    const name = venueDisplayName(venue)
    if (!venue.isActive) throw new DomainRuleError(`${name} is not taking bookings.`)
    if (minutesOf(candidate.endTime) <= minutesOf(candidate.startTime)) throw new DomainRuleError('The end time must be after the start time.')
    if (minutesOf(candidate.startTime) < minutesOf(this.DayStarts) || minutesOf(candidate.endTime) > minutesOf(this.DayEnds))
      throw new DomainRuleError(`Bookings must fall between ${clock(this.DayStarts)} and ${clock(this.DayEnds)}.`)
    if (candidate.attendees > venue.capacity)
      throw new DomainRuleError(`${name} seats ${venue.capacity}, but ${candidate.attendees} people are expected.`)
    const clash = firstClash(candidate, venueBookings)
    if (clash) throw new DomainRuleError(`${name} is already booked ${slot(clash)} for ${clash.title}.`)
  },

  /** A cohort cannot be in two lectures at once, wherever they are held. */
  ensureCohortFree(candidate: BookingSlot, cohortLectures: readonly BookingSlot[]): void {
    const clash = firstClash(candidate, cohortLectures)
    if (clash) throw new DomainRuleError(`This cohort already has ${clash.title} ${slot(clash)}.`)
  },
}

function firstClash(candidate: BookingSlot, others: readonly BookingSlot[]): BookingSlot | undefined {
  return others.find((b) => b !== candidate && (candidate.id === 0 || b.id !== candidate.id)
    && clashesWith(b, candidate.date, candidate.startTime, candidate.endTime))
}

const slot = (b: BookingSlot) => `on ${formatDayMonthYear(b.date)} from ${clock(b.startTime)} to ${clock(b.endTime)}`
