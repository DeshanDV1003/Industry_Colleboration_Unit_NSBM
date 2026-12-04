import type { SkillEvidenceDto } from '../../common/evidence.js'

/** An open vacancy compared with the student's profile. The match counts required-skill overlap only. */
export interface VacancyMatchDto {
  id: number; title: string; description: string; companyName: string; careerPathName: string; workMode: string; location: string
  durationMonths: number; closingDate: string; matchPercent: number; required: SkillEvidenceDto[]; preferred: SkillEvidenceDto[]
  myApplicationStatus: string | null
}
export interface MyApplicationDto {
  id: number; vacancyId: number; vacancyTitle: string; companyName: string; workMode: string; status: string; submittedAt: Date
  statusChangedAt: Date; matchPercentAtSubmission: number; coverNote: string
}
