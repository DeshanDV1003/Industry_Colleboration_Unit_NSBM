/** Topic-based feedback on one answer. Simple keyword checks — not AI grading. */
export interface AnswerFeedbackDto {
  answerId: number; text: string; inputMode: string; answeredAt: Date; wordCount: number; matchedTopics: string[]
  topicsToConsider: string[]; coveragePercent: number; notes: string[]
}
export interface InterviewQuestionDto { id: number; topic: string; prompt: string; tip: string; latestAnswer: AnswerFeedbackDto | null; followUps: InterviewQuestionDto[] }
/** Questions for one stage. For the technical stage, careerPathId is null until a path is chosen. */
export interface InterviewSessionDto { stage: string; careerPathId: number | null; careerPathName: string | null; questions: InterviewQuestionDto[] }
export interface ReportItemDto { stage: string; careerPathName: string | null; topic: string; prompt: string; isFollowUp: boolean; answer: AnswerFeedbackDto }
export interface InterviewReportDto { studentName: string; studentNo: string; generatedAt: Date; items: ReportItemDto[] }
