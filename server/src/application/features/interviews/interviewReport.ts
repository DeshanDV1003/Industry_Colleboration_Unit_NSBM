import { InterviewStage } from '../../../domain/enums.js'
import { compareText } from '../../../shared/text.js'
import { fullName } from '../../common/currentProfile.js'
import type { Db } from '../../common/interfaces.js'
import type { InterviewReportDto } from './interviewDtos.js'
import { buildFeedback, latestByQuestion } from './interviewFeedback.js'

/** A student's interview report: their latest answer to every question practised, soft skills first. */
export async function buildInterviewReport(db: Db, student: { id: number; firstName: string; lastName: string; studentNo: string }, generatedAt: Date): Promise<InterviewReportDto> {
  const answers = await db.interviewAnswer.findMany({ where: { studentId: student.id }, include: { question: { include: { careerPath: { select: { name: true } } } } } })
  const nullsFirst = (a: string | null, b: string | null) => (a === b ? 0 : a === null ? -1 : b === null ? 1 : compareText(a, b))
  const items = [...latestByQuestion(answers).values()]
    .sort((a, b) => InterviewStage.numberOf(a.question.stage as InterviewStage) - InterviewStage.numberOf(b.question.stage as InterviewStage)
      || nullsFirst(a.question.careerPath?.name ?? null, b.question.careerPath?.name ?? null)
      || (a.question.parentQuestionId ?? a.question.id) - (b.question.parentQuestionId ?? b.question.id)
      || Number(a.question.parentQuestionId !== null) - Number(b.question.parentQuestionId !== null))
    .map((a) => ({
      stage: a.question.stage, careerPathName: a.question.careerPath?.name ?? null, topic: a.question.topic, prompt: a.question.prompt,
      isFollowUp: a.question.parentQuestionId !== null, answer: buildFeedback(a, a.question),
    }))
  return { studentName: fullName(student), studentNo: student.studentNo, generatedAt, items }
}
