import type { EventFormat, ModerationStatus } from '../../../domain/enums.js'

/** A row on the partner's event list and the Unit's review board. */
export interface IndustryEventListItemDto {
  id: number; title: string; companyName: string; format: EventFormat; startDate: string; endDate: string; capacity: number
  registeredCount: number; isTeamEvent: boolean; status: ModerationStatus; createdAt: Date; reviewedAt: Date | null
  reviewNote: string | null; canBeEdited: boolean
}

/** Full event for editing (partner) or review (Unit admin). */
export interface IndustryEventDto {
  id: number; title: string; description: string; companyName: string; format: EventFormat; startDate: string; endDate: string
  location: string; capacity: number; registrationClosesOn: string; minTeamSize: number | null; maxTeamSize: number | null
  registeredCount: number; status: ModerationStatus; reviewedBy: string | null; reviewNote: string | null
  canBeEdited: boolean; canBeReviewed: boolean
}

export interface EventAttendeeDto {
  registrationId: number; studentName: string; studentNo: string; programme: string; teamName: string | null
  registeredAt: Date; attended: boolean; certificateCode: string | null
}

/** The host's attendance sheet: who registered, who came, who has a certificate. */
export interface EventAttendanceDto {
  eventId: number; title: string; startDate: string; endDate: string; hasStarted: boolean; hasEnded: boolean; attendees: EventAttendeeDto[]
}

/** What a partner fills in to propose an event. Leave both team sizes empty for an individual event. */
export interface IndustryEventInput {
  title: string | null; description: string | null; format: EventFormat | null; startDate: Date; endDate: Date; location: string | null
  capacity: number; registrationClosesOn: Date; minTeamSize: number | null; maxTeamSize: number | null
}
