import type { AttemptReviewDto } from '../taskReviews/getAttemptsForReview.js'

export interface TaskLibraryItemDto {
  id: number; title: string; summary: string; companyName: string; careerPathId: number; careerPathName: string; level: string
  situation: string; estimatedMinutes: number; skills: string[]; checkCount: number; myAttemptCount: number
  myBestPassedChecks: number | null; knowledgeCheckDone: boolean; assignedBy: string | null
}
export interface CheckSummaryDto { id: number; description: string }
export interface WorkbenchTaskDto {
  id: number; title: string; summary: string; instructions: string; companyName: string; careerPathName: string; level: string
  situation: string; estimatedMinutes: number; starterLanguage: string | null; starterCode: string | null; skills: string[]
  checks: CheckSummaryDto[]; knowledgeQuestionCount: number
}
/** Outcome of one check. The hint is shown only for failed checks. */
export interface CheckResultDto { checkId: number; description: string; passed: boolean; hint: string | null }
export interface TaskAttemptDto {
  id: number; attemptNumber: number; submittedAt: Date; passedChecks: number; totalChecks: number; code: string
  results: CheckResultDto[]; reviews: AttemptReviewDto[]
}
export interface WorkbenchDto { task: WorkbenchTaskDto; attempts: TaskAttemptDto[]; knowledgeCheckSubmittedAt: Date | null }
export interface KnowledgeCheckQuestionDto { id: number; prompt: string; answer: string | null }
export interface KnowledgeCheckDto { taskId: number; taskTitle: string; hasAttempt: boolean; submittedAt: Date | null; questions: KnowledgeCheckQuestionDto[] }
