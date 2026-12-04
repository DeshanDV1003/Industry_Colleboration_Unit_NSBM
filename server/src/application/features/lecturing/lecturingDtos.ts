import type { LearningStage, SupportSignal } from '../../../domain/enums.js'

export interface StudentDirectoryItemDto {
  id: number
  name: string
  studentNo: string
  programme: string
  careerPathName: string | null
  tasksAttempted: number
  roadmapPercent: number
  lastActivityAt: Date | null
  signals: SupportSignal[]
}

export interface InsightAttemptDto {
  taskId: number
  taskTitle: string
  attempts: number
  bestPassedChecks: number
  totalChecks: number
  lastSubmittedAt: Date
  knowledgeCheckDone: boolean
}

export interface KnowledgeAnswerViewDto { prompt: string; answer: string }
export interface KnowledgeCheckViewDto { taskTitle: string; submittedAt: Date; answers: KnowledgeAnswerViewDto[] }
export interface SupportNoteDto { id: number; lecturerName: string; text: string; createdAt: Date }
export interface TaskAssignmentDto { id: number; taskId: number; taskTitle: string; lecturerName: string; note: string | null; assignedAt: Date }
export interface ActivityItemDto { at: Date; description: string }

/** Everything a lecturer needs to guide one student. For support and feedback, never for ranking. */
export interface StudentInsightsDto {
  id: number
  name: string
  studentNo: string
  programme: string
  batch: string
  careerPathName: string | null
  baselinePercent: number | null
  roadmapCompleted: number
  roadmapTotal: number
  signals: SupportSignal[]
  practisedSkills: string[]
  listedOnlySkills: string[]
  attempts: InsightAttemptDto[]
  knowledgeChecks: KnowledgeCheckViewDto[]
  assignments: TaskAssignmentDto[]
  notes: SupportNoteDto[]
  recentActivity: ActivityItemDto[]
}

export interface AssignableTaskDto { id: number; title: string; careerPathName: string; level: LearningStage; companyName: string }
