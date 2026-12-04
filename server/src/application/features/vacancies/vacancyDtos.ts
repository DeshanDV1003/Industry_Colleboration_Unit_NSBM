import type { WorkMode } from '../../../domain/enums.js'
import type { SkillRefDto } from '../../common/skillRef.js'

export interface VacancyListItemDto {
  id: number; title: string; companyName: string; careerPathName: string; workMode: string; location: string; closingDate: string
  status: string; createdAt: Date; reviewedAt: Date | null; reviewNote: string | null; applicationCount: number
}
/** The complete vacancy, as seen by its company and by the Unit's reviewers. */
export interface VacancyDto {
  id: number; title: string; description: string; careerPathId: number; careerPathName: string; workMode: string; location: string
  durationMonths: number; closingDate: string; companyName: string; status: string; createdAt: Date; reviewedAt: Date | null
  reviewedBy: string | null; reviewNote: string | null; canBeEdited: boolean; canBeReviewed: boolean
  requiredSkills: SkillRefDto[]; preferredSkills: SkillRefDto[]
}
/** Everything a partner provides when posting or editing an internship vacancy. */
export interface VacancyInput {
  title: string | null; description: string | null; careerPathId: number; workMode: WorkMode | null; location: string | null
  durationMonths: number; closingDate: Date | null; requiredSkillIds: number[]; preferredSkillIds: number[]
}
