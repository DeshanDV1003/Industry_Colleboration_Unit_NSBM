import type { LearningStage, WorkSituation } from '../../../domain/enums.js'
import type { SkillRefDto } from '../../common/skillRef.js'

export interface IndustryTaskListItemDto {
  id: number; title: string; companyName: string; careerPathName: string; level: string; situation: string; status: string
  createdAt: Date; reviewedAt: Date | null; reviewNote: string | null; attemptCount: number
}
export interface TaskCheckDto { id: number; description: string; pattern: string; shouldMatch: boolean; hint: string | null }
export interface KnowledgeQuestionDto { id: number; prompt: string }
/** The complete task, as seen by its company and by the Unit's reviewers. */
export interface IndustryTaskDto {
  id: number; title: string; summary: string; instructions: string; careerPathId: number; careerPathName: string; level: string
  situation: string; estimatedMinutes: number; starterLanguage: string | null; starterCode: string | null; companyName: string
  status: string; createdAt: Date; reviewedAt: Date | null; reviewedBy: string | null; reviewNote: string | null
  canBeEdited: boolean; canBeReviewed: boolean; skills: SkillRefDto[]; checks: TaskCheckDto[]; knowledgeQuestions: KnowledgeQuestionDto[]
}
export interface TaskCheckInput { description: string | null; pattern: string | null; shouldMatch: boolean; hint: string | null }
/** Everything a partner provides when creating or editing an industry task. */
export interface IndustryTaskInput {
  title: string | null; summary: string | null; instructions: string | null; careerPathId: number; level: LearningStage | null
  situation: WorkSituation | null; estimatedMinutes: number; starterLanguage: string | null; starterCode: string | null
  skillIds: number[]; checks: TaskCheckInput[]; knowledgeQuestions: string[]
}
