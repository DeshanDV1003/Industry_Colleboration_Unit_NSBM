/** The baseline for the student's chosen path. careerPathId is null until a path is chosen. */
export interface BaselineDto { careerPathId: number | null; careerPathName: string | null; questions: BaselineQuestionDto[]; latestResult: BaselineResultDto | null }
export interface BaselineQuestionDto { id: number; prompt: string; skillName: string; options: BaselineOptionDto[] }
export interface BaselineOptionDto { id: number; text: string }
export interface BaselineResultDto {
  attemptId: number; completedAt: Date; correctCount: number; questionCount: number; scorePercent: number
  skills: SkillSnapshotDto[]; review: QuestionReviewDto[]
}
export interface SkillSnapshotDto { skillId: number; skillName: string; correct: number; total: number; signal: string }
export interface QuestionReviewDto {
  questionId: number; prompt: string; skillName: string; isCorrect: boolean; selectedOption: string; correctOption: string; explanation: string | null
}
