import { AiInterviewSessionRules } from '../../../domain/entities/aiInterviewSession.js'
import type { AiInterviewStatus, AiTurnSpeaker, InterviewStage } from '../../../domain/enums.js'
import { AiInterviewRubric } from '../../../domain/rules/aiInterviewRubric.js'
import { NotFoundError } from '../../common/errors.js'
import type { Db } from '../../common/interfaces.js'
import type { AiInterviewDto } from './aiInterviewDtos.js'

export interface SessionTurn { id?: number; order: number; speaker: AiTurnSpeaker; text: string; createdAt: Date }
export interface SessionScore { criterion: string; score: number; comment: string }

/** A practice interview held in memory while the AI works on it; saved with saveSession. */
export interface SessionState {
  id: number | null
  studentId: number
  stage: InterviewStage
  targetRole: string
  focusSkills: string
  status: AiInterviewStatus
  consentedAt: Date
  startedAt: Date
  completedAt: Date | null
  feedbackSummary: string | null
  strengths: string | null
  improvements: string | null
  turns: SessionTurn[]
  scores: SessionScore[]
}

/** Loads one of the student's own sessions with its turns and scores. Another student's id is simply not found. */
export async function loadOwnSession(db: Db, sessionId: number, studentId: number): Promise<SessionState> {
  const s = await db.aiInterviewSession.findFirst({ where: { id: sessionId, studentId }, include: { turns: true, scores: true } })
  if (!s) throw NotFoundError.for('Practice interview', sessionId)
  return {
    id: s.id, studentId: s.studentId, stage: s.stage as InterviewStage, targetRole: s.targetRole, focusSkills: s.focusSkills,
    status: s.status as AiInterviewStatus, consentedAt: s.consentedAt, startedAt: s.startedAt, completedAt: s.completedAt,
    feedbackSummary: s.feedbackSummary, strengths: s.strengths, improvements: s.improvements,
    turns: s.turns.map((t) => ({ id: t.id, order: t.order, speaker: t.speaker as AiTurnSpeaker, text: t.text, createdAt: t.createdAt })),
    scores: s.scores.map((x) => ({ criterion: x.criterion, score: x.score, comment: x.comment })),
  }
}

/** Saves the session: creates it the first time, then adds new turns and, once completed, the feedback. */
export async function saveSession(db: Db, s: SessionState): Promise<void> {
  const fields = {
    status: s.status, completedAt: s.completedAt, feedbackSummary: s.feedbackSummary, strengths: s.strengths, improvements: s.improvements,
  }
  if (s.id === null) {
    const created = await db.aiInterviewSession.create({
      data: { studentId: s.studentId, stage: s.stage, targetRole: s.targetRole, focusSkills: s.focusSkills, consentedAt: s.consentedAt, startedAt: s.startedAt, ...fields },
    })
    s.id = created.id
  } else {
    await db.aiInterviewSession.update({ where: { id: s.id }, data: fields })
  }
  for (const turn of s.turns.filter((t) => t.id === undefined)) {
    const created = await db.aiInterviewTurn.create({ data: { sessionId: s.id, order: turn.order, speaker: turn.speaker, text: turn.text, createdAt: turn.createdAt } })
    turn.id = created.id
  }
  if (s.status === 'Completed' && s.scores.length > 0 && (await db.aiInterviewScore.count({ where: { sessionId: s.id } })) === 0)
    await db.aiInterviewScore.createMany({ data: s.scores.map((x) => ({ sessionId: s.id!, ...x })) })
}

export function askQuestion(s: SessionState, text: string, at: Date): void {
  const order = AiInterviewSessionRules.ensureCanAsk(s)
  s.turns.push({ order, speaker: 'Interviewer', text, createdAt: at })
}

export function answerQuestion(s: SessionState, text: string, at: Date): void {
  const order = AiInterviewSessionRules.ensureCanAnswer(s)
  s.turns.push({ order, speaker: 'Student', text, createdAt: at })
}

export function complete(s: SessionState, summary: string, strengths: string[], improvements: string[], scores: SessionScore[], at: Date): void {
  s.scores = AiInterviewSessionRules.completion(s, scores)
  s.feedbackSummary = summary
  s.strengths = strengths.join('\n')
  s.improvements = improvements.join('\n')
  s.status = 'Completed'
  s.completedAt = at
}

/** .NET Math.Round(x, 1): to one decimal, halves to even. */
export function roundOneDecimal(value: number): number {
  const scaled = value * 10
  const floor = Math.floor(scaled)
  const diff = scaled - floor
  const rounded = Math.abs(diff - 0.5) < 1e-9 ? (floor % 2 === 0 ? floor : floor + 1) : Math.round(scaled)
  return rounded / 10
}

const splitLines = (text: string | null) => (text?.trim() ? text.split('\n').map((l) => l.trim()).filter((l) => l.length > 0) : [])

export function toDto(s: SessionState): AiInterviewDto {
  const turns = [...s.turns].sort((a, b) => a.order - b.order).map((t) => ({ order: t.order, speaker: t.speaker, text: t.text, createdAt: t.createdAt }))
  let feedback = null
  if (s.status === 'Completed') {
    const criteria = AiInterviewRubric.criteriaFor(s.stage)
    const scores = [...s.scores].sort((a, b) => criteria.indexOf(a.criterion) - criteria.indexOf(b.criterion))
      .map((x) => ({ criterion: x.criterion, score: x.score, comment: x.comment }))
    feedback = {
      summary: s.feedbackSummary ?? '', strengths: splitLines(s.strengths), improvements: splitLines(s.improvements), scores,
      averageScore: scores.length === 0 ? 0 : roundOneDecimal(scores.reduce((sum, x) => sum + x.score, 0) / scores.length),
    }
  }
  return {
    id: s.id!, stage: s.stage, targetRole: s.targetRole, status: s.status, startedAt: s.startedAt, completedAt: s.completedAt,
    questionsPerSession: AiInterviewRubric.QuestionsPerSession, questionCount: AiInterviewSessionRules.questionCount(s),
    awaitingAnswer: AiInterviewSessionRules.awaitingAnswer(s), needsNextStep: AiInterviewSessionRules.awaitingInterviewer(s), turns, feedback,
  }
}
