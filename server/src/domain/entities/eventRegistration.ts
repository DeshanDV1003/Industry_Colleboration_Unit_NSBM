import { DomainRuleError } from '../domainRuleError.js'

export interface AttendanceFacts {
  attended: boolean
  certificateCode: string | null
}

/** A student's place at an event. The host company records attendance and issues the certificate. */
export const EventRegistrationRules = {
  hasCertificate: (r: AttendanceFacts) => r.certificateCode !== null,
  ensureAttendanceChange(r: AttendanceFacts, attended: boolean): void {
    if (r.certificateCode !== null && !attended)
      throw new DomainRuleError('A certificate was already issued, so attendance can no longer be removed.')
  },
  /** Only attendees get a certificate, and each registration gets at most one. */
  canIssueCertificate: (r: AttendanceFacts) => r.attended && r.certificateCode === null,
}
