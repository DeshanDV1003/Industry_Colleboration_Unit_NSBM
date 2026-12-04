import { defineEnum, type CalendarAudience, type CalendarEventType } from '../../../domain/enums.js'

/** Where a calendar entry comes from: a planned Unit event or one of the viewer's own dates. */
export const CalendarEntrySource = defineEnum('CalendarEntrySource',
  ['UnitEvent', 'PlannerDeadline', 'VacancyClosing', 'AssignedTask', 'InterviewInvite', 'IndustryEvent', 'HallBooking'])
export type CalendarEntrySource = (typeof CalendarEntrySource.values)[number]

/** One entry on a viewer's calendar. Only Unit events carry an event id, type and audience. */
export interface CalendarEntryDto {
  key: string; source: CalendarEntrySource; title: string; description: string | null; startDate: string; endDate: string
  eventId: number | null; eventType: CalendarEventType | string | null; audience: CalendarAudience | string | null; location: string | null
  careerPathId: number | null; careerPathName: string | null; industryTaskId: number | null; vacancyId: number | null; industryEventId: number | null
}

export interface CalendarOptionDto { id: number; name: string }
/** What the admin can link a calendar event to. */
export interface CalendarOptionsDto { careerPaths: CalendarOptionDto[]; tasks: CalendarOptionDto[]; vacancies: CalendarOptionDto[] }

export interface CalendarEventInput {
  title: string | null; description: string | null; type: CalendarEventType | null; audience: CalendarAudience | null
  startDate: Date | null; endDate: Date | null; location: string | null; careerPathId: number | null; industryTaskId: number | null; vacancyId: number | null
}

/** A calendar entry with every optional property present (null when unused), as the API always sent them. */
export function calendarEntry(key: string, source: CalendarEntrySource, title: string, description: string | null, startDate: string, endDate: string,
  extra: Partial<Omit<CalendarEntryDto, 'key' | 'source' | 'title' | 'description' | 'startDate' | 'endDate'>> = {}): CalendarEntryDto {
  return {
    key, source, title, description, startDate, endDate, eventId: null, eventType: null, audience: null, location: null,
    careerPathId: null, careerPathName: null, industryTaskId: null, vacancyId: null, industryEventId: null, ...extra,
  }
}
