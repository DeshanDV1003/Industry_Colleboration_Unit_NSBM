import type { InterviewStage } from '../../../domain/enums.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { InterviewQuestionDto, InterviewSessionDto } from './interviewDtos.js'
import { buildFeedback, latestByQuestion } from './interviewFeedback.js'

interface QuestionRow { id: number; topic: string; prompt: string; tip: string; keywords: string; sortOrder: number; followUps?: QuestionRow[] }

/** The questions of one stage with the student's latest answer to each. Technical questions use the given path, or the student's own. */
export async function getInterviewSession(ctx: AppContext, stage: InterviewStage, careerPathId: number | null): Promise<InterviewSessionDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = stage === 'Technical' ? careerPathId ?? student.careerPathId : null
  if (stage === 'Technical' && pathId === null) return { stage, careerPathId: null, careerPathName: null, questions: [] }
  const pathName = pathId === null ? null : (await db.careerPath.findUnique({ where: { id: pathId }, select: { name: true } }))?.name ?? null
  const questions = await db.interviewQuestion.findMany({
    where: { stage, careerPathId: pathId, parentQuestionId: null }, orderBy: { sortOrder: 'asc' }, include: { followUps: true },
  })
  const ids = questions.flatMap((q) => [...q.followUps.map((f) => f.id), q.id])
  const latest = latestByQuestion(await db.interviewAnswer.findMany({ where: { studentId: student.id, questionId: { in: ids } } }))
  const toDto = (q: QuestionRow): InterviewQuestionDto => {
    const answer = latest.get(q.id)
    return {
      id: q.id, topic: q.topic, prompt: q.prompt, tip: q.tip, latestAnswer: answer ? buildFeedback(answer, q) : null,
      followUps: [...(q.followUps ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((f) => toDto({ ...f, followUps: [] })),
    }
  }
  return { stage, careerPathId: pathId, careerPathName: pathName, questions: questions.map(toDto) }
}
