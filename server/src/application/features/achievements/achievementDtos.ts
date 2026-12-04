import type { ModerationStatus, ProgressLevel } from '../../../domain/enums.js'

/** recentWeeks: whether each of the last weeks had practice, oldest first, ending this week. */
export interface ProgressDto {
  currentStreak: number; bestStreak: number; activeThisWeek: boolean; recentWeeks: boolean[]; level: ProgressLevel
  roadmapCompleted: number; roadmapTotal: number
}
export interface BadgeDto {
  id: number; skillId: number; skillName: string; status: ModerationStatus; requestedAt: Date; reviewedAt: Date | null
  reviewerName: string | null; reviewNote: string | null; verificationCode: string | null
}
/** A skill the student has practice evidence for, with the badge status if they already asked. */
export interface BadgeEligibleSkillDto { skillId: number; skillName: string; sources: string[]; badgeStatus: ModerationStatus | null }
export interface ProfileCardSettingsDto { isShared: boolean; slug: string | null }
export interface AchievementsDto {
  progress: ProgressDto; badges: BadgeDto[]; eligibleSkills: BadgeEligibleSkillDto[]; certificateCount: number; profileCard: ProfileCardSettingsDto
}
/** A badge request as a lecturer reviews it. */
export interface BadgeReviewItemDto {
  id: number; studentName: string; studentNo: string; programme: string; careerPathName: string | null; skillName: string
  evidence: string[]; studentNote: string | null; requestedAt: Date; status: ModerationStatus; reviewerName: string | null
  reviewNote: string | null; reviewedAt: Date | null
}
export interface CardBadgeDto { skillName: string; verificationCode: string; approvedAt: Date }
export interface CardCertificateDto { eventTitle: string; companyName: string; code: string; issuedAt: Date }
/** The public profile card. Holds only what the student chose to share: no grades, no scores, no contact details. */
export interface ProfileCardDto {
  fullName: string; programme: string; careerPathName: string | null; level: ProgressLevel; currentStreak: number; bestStreak: number
  badges: CardBadgeDto[]; certificates: CardCertificateDto[]
}

export const profileCardSettings = (s: { shareProfileCard: boolean; profileCardSlug: string | null }): ProfileCardSettingsDto =>
  ({ isShared: s.shareProfileCard, slug: s.shareProfileCard ? s.profileCardSlug : null })
