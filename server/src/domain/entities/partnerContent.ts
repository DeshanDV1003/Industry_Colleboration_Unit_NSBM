import type { ModerationStatus } from '../enums.js'

/**
 * Content authored by an industry partner (tasks, vacancies, events). It reaches students only after the
 * Industry Collaboration Unit approves it; editing sends it back for review.
 */
export interface PartnerContentFacts {
  companyId: number
  status: ModerationStatus | string
}

export interface ReviewFields {
  status: ModerationStatus
  reviewedAt: Date | null
  reviewedBy: string | null
  reviewNote: string | null
}

/** Partners may change content only while it is waiting for review or after it was rejected. */
export const canBeEdited = (content: PartnerContentFacts) => content.status !== 'Approved'
export const canBeReviewed = (content: PartnerContentFacts) => content.status === 'Pending'

export function approval(reviewer: string, at: Date, note: string | null | undefined): ReviewFields {
  return review('Approved', reviewer, at, note)
}

export function rejection(reviewer: string, at: Date, note: string): ReviewFields {
  return review('Rejected', reviewer, at, note)
}

/** Sends edited content back to the review queue. */
export function resubmission(): ReviewFields {
  return { status: 'Pending', reviewedAt: null, reviewedBy: null, reviewNote: null }
}

function review(status: ModerationStatus, reviewer: string, at: Date, note: string | null | undefined): ReviewFields {
  return { status, reviewedBy: reviewer, reviewedAt: at, reviewNote: note && note.trim().length > 0 ? note.trim() : null }
}
