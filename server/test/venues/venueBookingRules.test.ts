import { describe, expect, it } from 'vitest'
import { clashesWith, VenueBookingRules, type BookingSlot } from '../../src/domain/rules/venueBookingRules.js'
import { DomainRuleError } from '../../src/domain/domainRuleError.js'
import { addDays, dateOnly, timeOnly } from '../../src/shared/dates.js'

const Day = dateOnly(2026, 11, 30)
const Hall = { code: 'LH-101', name: 'Lecture Hall 101', capacity: 100, isActive: true }
let nextId = 1
const booking = (startHour: number, endHour: number, attendees = 50, date = Day): BookingSlot & { attendees: number } =>
  ({ id: nextId++, title: `Lecture ${startHour}`, date, startTime: timeOnly(startHour), endTime: timeOnly(endHour), attendees })

describe('venue booking rules', () => {
  it.each([[9, 11, true], [10, 12, true], [8, 10, true], [9, 10, true], [11, 13, false], [7, 9, false]])(
    'slots clash only when times overlap (%i-%i)', (start, end, clashes) => {
      expect(clashesWith(booking(9, 11), Day, timeOnly(start), timeOnly(end))).toBe(clashes)
    })
  it('different days never clash', () => expect(clashesWith(booking(9, 11), addDays(Day, 1), timeOnly(9), timeOnly(11))).toBe(false))
  it('free slot is bookable', () => VenueBookingRules.ensureBookable(Hall, booking(11, 13), [booking(9, 11)]))
  it('clashing slot names the existing booking', () => {
    expect(() => VenueBookingRules.ensureBookable(Hall, booking(10, 12), [booking(9, 11)])).toThrow(/Lecture 9/)
  })
  it('a booking does not clash with itself', () => {
    const b = booking(9, 11)
    VenueBookingRules.ensureBookable(Hall, b, [b])
  })
  it('over capacity is rejected', () => expect(() => VenueBookingRules.ensureBookable(Hall, booking(9, 11, 101), [])).toThrow(DomainRuleError))
  it('outside teaching hours is rejected', () => expect(() => VenueBookingRules.ensureBookable(Hall, booking(20, 22), [])).toThrow(DomainRuleError))
  it('inactive venue takes no bookings', () => {
    expect(() => VenueBookingRules.ensureBookable({ ...Hall, code: 'LH-999', name: 'Closed', isActive: false }, booking(9, 11), [])).toThrow(DomainRuleError)
  })
  it('a cohort cannot be in two places at once', () => {
    const elsewhere = booking(9, 11)
    expect(() => VenueBookingRules.ensureCohortFree(booking(10, 11), [elsewhere])).toThrow(DomainRuleError)
    VenueBookingRules.ensureCohortFree(booking(11, 12), [elsewhere])
  })
})
