import type { SkillEvidenceDto } from '../../common/evidence.js'

export interface CompanyApplicationDto {
  id: number; vacancyId: number; vacancyTitle: string; studentId: number; studentName: string; studentNo: string; programme: string
  status: string; submittedAt: Date; matchPercentAtSubmission: number; coverNote: string
}
/** A student who opted in to profile sharing. */
export interface SharedProfileDto { studentId: number; studentName: string; studentNo: string; programme: string; careerPathName: string | null }
/** Each vacancy requirement compared with the candidate's skills. Supports a human reviewer — it never makes a hiring decision. */
export interface CandidateEvidenceDto {
  studentId: number; studentName: string; studentNo: string; programme: string; careerPathName: string | null; vacancyId: number
  vacancyTitle: string; matchPercent: number; required: SkillEvidenceDto[]; preferred: SkillEvidenceDto[]
  applicationId: number | null; applicationStatus: string | null; coverNote: string | null
}
