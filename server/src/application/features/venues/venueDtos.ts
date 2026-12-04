import type { VenueBookingPurpose, VenueType } from '../../../domain/enums.js'

export interface VenueDto {
  id: number; code: string; name: string; building: string; type: string; capacity: number
  facilities: string | null; isActive: boolean; upcomingBookings: number
}

/** One allocation. Times are local campus times; past bookings are kept as a record. */
export interface VenueBookingDto {
  id: number; venueId: number; venueCode: string; venueName: string; purpose: string; title: string
  date: string; startTime: string; endTime: string; programme: string | null; academicYear: number | null
  industryEventId: number | null; calendarEventId: number | null; attendees: number; note: string | null
  bookedByName: string; isPast: boolean
}

export interface CohortOptionDto { programme: string; academicYear: number; studentCount: number }
export interface EventOptionDto {
  id: number; title: string; host: string | null; startDate: string; endDate: string; capacity: number | null; hasHall: boolean
}
export interface VenueBookingOptionsDto { cohorts: CohortOptionDto[]; industryEvents: EventOptionDto[]; unitEvents: EventOptionDto[] }

export interface VenueInput {
  code: string | null; name: string | null; building: string | null; type: VenueType | null
  capacity: number; facilities: string | null; isActive: boolean
}

/**
 * A hall allocation. A lecture names its cohort and can repeat weekly; an event booking links the event and
 * takes its title when none is given. Attendees default to the cohort size or event capacity.
 */
export interface VenueBookingInput {
  venueId: number; purpose: VenueBookingPurpose | null; title: string | null; date: Date | null
  startTime: Date | null; endTime: Date | null; programme: string | null; academicYear: number | null
  industryEventId: number | null; calendarEventId: number | null; expectedAttendees: number | null
  note: string | null; repeatWeeks: number
}
