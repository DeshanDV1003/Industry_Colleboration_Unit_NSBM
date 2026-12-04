import type { EventFormat } from '../../../domain/enums.js'

/**
 * An approved event as a student sees it. registrationOpen: registrations and team changes are still allowed.
 * isOpen: a new student can register now (open and not full).
 */
export interface EventCardDto {
  id: number; title: string; companyName: string; format: EventFormat; startDate: string; endDate: string; location: string
  capacity: number; registeredCount: number; registrationClosesOn: string; minTeamSize: number | null; maxTeamSize: number | null
  isRegistered: boolean; registrationOpen: boolean; isOpen: boolean; hasEnded: boolean; hasCertificate: boolean
}
export interface EventTeamSummaryDto { id: number; name: string; memberCount: number; isFull: boolean }
export interface TeamMemberDto { name: string; isCaptain: boolean; isMe: boolean }
/** The student's own team. The join code is shown only to members so they can invite others. */
export interface MyTeamDto { id: number; name: string; joinCode: string; isCaptain: boolean; members: TeamMemberDto[] }
export interface EventDetailDto { event: EventCardDto; description: string; myTeam: MyTeamDto | null; teams: EventTeamSummaryDto[]; myCertificateCode: string | null }
/** A participation certificate. Anyone with the code can verify it. */
export interface CertificateDto {
  code: string; studentName: string; eventTitle: string; companyName: string; format: EventFormat; startDate: string; endDate: string
  teamName: string | null; issuedAt: Date
}
