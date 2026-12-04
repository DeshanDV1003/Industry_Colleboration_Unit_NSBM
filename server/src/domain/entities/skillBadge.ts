import { DomainRuleError } from '../domainRuleError.js'
import type { ModerationStatus } from '../enums.js'

export interface BadgeRequestFields {
  evidenceSummary: string
  studentNote: string | null
  requestedAt: Date
  status: ModerationStatus
  reviewerName: null
  reviewNote: null
  reviewedAt: null
}

const clean = (note: string | null | undefined) => (note && note.trim().length > 0 ? note.trim() : null)

/**
 * A skill badge a student asks for once the platform has practice evidence. A lecturer reviews the evidence and
 * approves or declines it; only approved badges appear on the student's profile card. One badge per skill.
 */
export const SkillBadgeRules = {
  request(evidenceSummary: string, note: string | null | undefined, at: Date): BadgeRequestFields {
    return { evidenceSummary, studentNote: clean(note), requestedAt: at, status: 'Pending', reviewerName: null, reviewNote: null, reviewedAt: null }
  },
  /** A declined badge can be asked for again, for example after more practice. */
  requestAgain(status: string, evidenceSummary: string, note: string | null | undefined, at: Date): BadgeRequestFields {
    if (status !== 'Rejected')
      throw new DomainRuleError(status === 'Approved' ? 'You already hold this badge.' : 'This badge is already waiting for review.')
    return this.request(evidenceSummary, note, at)
  },
  approve(status: string, reviewer: string, code: string, note: string | null | undefined, at: Date) {
    ensurePending(status)
    return { status: 'Approved' as const, verificationCode: code, reviewerName: reviewer, reviewNote: clean(note), reviewedAt: at }
  },
  decline(status: string, reviewer: string, note: string | null | undefined, at: Date) {
    ensurePending(status)
    if (!note || note.trim().length === 0) throw new DomainRuleError('Tell the student why, so they know what to practise.')
    return { status: 'Rejected' as const, reviewerName: reviewer, reviewNote: clean(note), reviewedAt: at }
  },
}

function ensurePending(status: string): void {
  if (status !== 'Pending') throw new DomainRuleError('Only badges waiting for review can be reviewed.')
}
