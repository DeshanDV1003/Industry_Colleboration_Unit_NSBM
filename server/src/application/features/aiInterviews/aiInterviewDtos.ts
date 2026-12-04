import type { AiInterviewStatus, AiTurnSpeaker, InterviewStage } from '../../../domain/enums.js'

export interface AiInterviewAvailabilityDto { isAvailable: boolean; questionsPerSession: number }
export interface AiInterviewSummaryDto {
  id: number; stage: InterviewStage; targetRole: string; status: AiInterviewStatus; startedAt: Date; completedAt: Date | null
  answerCount: number; averageScore: number | null
}
export interface AiInterviewTurnDto { order: number; speaker: AiTurnSpeaker; text: string; createdAt: Date }
export interface AiInterviewScoreDto { criterion: string; score: number; comment: string }
/** AI-generated practice feedback. It describes the answers, not the person, and is never shared. */
export interface AiInterviewFeedbackDto { summary: string; strengths: string[]; improvements: string[]; scores: AiInterviewScoreDto[]; averageScore: number }
/**
 * awaitingAnswer: the last message is an unanswered question. needsNextStep: the last message is an answer and the AI
 * has not replied yet (for example after a service error) — call continue.
 */
export interface AiInterviewDto {
  id: number; stage: InterviewStage; targetRole: string; status: AiInterviewStatus; startedAt: Date; completedAt: Date | null
  questionsPerSession: number; questionCount: number; awaitingAnswer: boolean; needsNextStep: boolean
  turns: AiInterviewTurnDto[]; feedback: AiInterviewFeedbackDto | null
}
