import { VenueBookingPurpose, VenueType } from '../../../domain/enums.js'
import { minutesOf } from '../../../shared/dates.js'
import type { RulesFor } from '../../common/validation.js'
import type { VenueBookingInput, VenueInput } from './venueDtos.js'

export const MaxCapacity = 2000
export const MaxRepeatWeeks = 15

export const venueInputRules: RulesFor<VenueInput> = (r) => {
  r.rule('Code', (x) => x.code).notEmpty().maximumLength(20)
  r.rule('Name', (x) => x.name).notEmpty().maximumLength(120)
  r.rule('Building', (x) => x.building).notEmpty().maximumLength(120)
  r.rule('Type', (x) => x.type).isInEnum(VenueType)
  r.rule('Capacity', (x) => x.capacity).inclusiveBetween(1, MaxCapacity)
  r.rule('Facilities', (x) => x.facilities).maximumLength(300)
}

const isNull = (v: unknown) => v === null || v === undefined
const mustBeEmpty = (display: string) => `'${display}' must be empty.`

export const venueBookingInputRules: RulesFor<VenueBookingInput> = (r) => {
  r.rule('VenueId', (x) => x.venueId).greaterThan(0)
  r.rule('Purpose', (x) => x.purpose).isInEnum(VenueBookingPurpose)
  r.rule('Title', (x) => x.title).maximumLength(150)
  r.rule('Note', (x) => x.note).maximumLength(500)
  r.rule('EndTime', (x) => x.endTime)
    .must((end, x) => end == null || x.startTime == null || minutesOf(end) > minutesOf(x.startTime))
    .withMessage('The end time must be after the start time.')
  r.rule('ExpectedAttendees', (x) => x.expectedAttendees).inclusiveBetween(1, MaxCapacity).when((x) => x.expectedAttendees !== null)
  r.rule('RepeatWeeks', (x) => x.repeatWeeks).inclusiveBetween(1, MaxRepeatWeeks)
  const lecture = (x: VenueBookingInput) => x.purpose === 'Lecture'
  r.when(lecture, (w) => {
    w.rule('Title', (x) => x.title).notEmpty().withMessage('Enter the module or lecture name.')
    w.rule('Programme', (x) => x.programme).notEmpty().withMessage('Choose the cohort.').maximumLength(150)
    w.rule('AcademicYear', (x) => x.academicYear).notNull().withMessage('Choose the cohort.').inclusiveBetween(1, 5)
    w.rule('IndustryEventId', (x) => x.industryEventId).must(isNull).withMessage(mustBeEmpty('Industry Event Id'))
    w.rule('CalendarEventId', (x) => x.calendarEventId).must(isNull).withMessage(mustBeEmpty('Calendar Event Id'))
  })
  r.when((x) => !lecture(x), (w) => {
    w.rule('RepeatWeeks', (x) => x.repeatWeeks).equal(1).withMessage('Only lectures repeat weekly.')
    w.rule('Programme', (x) => x.programme).must(isNull).withMessage(mustBeEmpty('Programme'))
    w.rule('AcademicYear', (x) => x.academicYear).must(isNull).withMessage(mustBeEmpty('Academic Year'))
  })
  r.when((x) => x.purpose === 'IndustryEvent', (w) => {
    w.rule('IndustryEventId', (x) => x.industryEventId).notNull().withMessage('Choose the partner event.')
    w.rule('CalendarEventId', (x) => x.calendarEventId).must(isNull).withMessage(mustBeEmpty('Calendar Event Id'))
  })
  r.when((x) => x.purpose === 'UnitEvent', (w) => {
    w.rule('CalendarEventId', (x) => x.calendarEventId).notNull().withMessage('Choose the calendar event.')
    w.rule('IndustryEventId', (x) => x.industryEventId).must(isNull).withMessage(mustBeEmpty('Industry Event Id'))
    w.rule('ExpectedAttendees', (x) => x.expectedAttendees).notNull().withMessage('Enter how many people are expected.')
  })
}

/** The venue columns an input sets. */
export function venueData(input: VenueInput) {
  return {
    code: input.code!.trim().toUpperCase(),
    name: input.name!.trim(),
    building: input.building!.trim(),
    type: input.type!,
    capacity: input.capacity,
    facilities: input.facilities?.trim() ? input.facilities.trim() : null,
    isActive: input.isActive,
  }
}
