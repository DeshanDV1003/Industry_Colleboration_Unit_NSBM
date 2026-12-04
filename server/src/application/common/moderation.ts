import type { ReviewDecision } from '../../domain/enums.js'
import { ReviewDecision as ReviewDecisionEnum } from '../../domain/enums.js'
import { approval, canBeEdited, canBeReviewed, rejection, type PartnerContentFacts, type ReviewFields } from '../../domain/entities/partnerContent.js'
import { BusinessRuleError, ForbiddenError } from './errors.js'
import type { RuleSet } from './validation.js'

/** An administrator's review of one piece of partner content. */
export interface ReviewCommand {
  id: number
  decision: ReviewDecision
  note: string | null
}

/** Applies an administrator's decision to pending partner content and returns the fields to save. */
export function applyReview(content: PartnerContentFacts, review: ReviewCommand, reviewerName: string, at: Date): ReviewFields {
  if (!canBeReviewed(content)) throw new BusinessRuleError('Only pending items can be reviewed.')
  return review.decision === 'Approve' ? approval(reviewerName, at, review.note) : rejection(reviewerName, at, review.note ?? '')
}

/** Guards partner edits: the content must belong to the partner's company and not be live yet. */
export function ensureEditableBy(content: PartnerContentFacts, partnerCompanyId: number): void {
  if (content.companyId !== partnerCompanyId) throw new ForbiddenError('This item belongs to another company.')
  if (!canBeEdited(content)) throw new BusinessRuleError('Approved items are live for students and can no longer be edited.')
}

/** Rules shared by every review command: a known decision, and a reason whenever content is rejected. */
export function reviewRules<T extends ReviewCommand>(r: RuleSet<T>): void {
  r.rule('Id', (x) => x.id).greaterThan(0)
  r.rule('Decision', (x) => x.decision).isInEnum(ReviewDecisionEnum)
  r.rule('Note', (x) => x.note).maximumLength(1000)
  r.rule('Note', (x) => x.note).notEmpty()
    .when((x) => x.decision === 'Reject')
    .withMessage('Tell the company why this was rejected so they can improve it.')
}
