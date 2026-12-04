import { SkillSignal } from '../../../domain/enums.js'
import { SkillSignalRules } from '../../../domain/rules/skillSignalRules.js'
import { compareText } from '../../../shared/text.js'
import type { Db } from '../../common/interfaces.js'
import type { BaselineResultDto, SkillSnapshotDto } from './baselineDtos.js'

export type BaselineQuestionRow = Awaited<ReturnType<typeof loadQuestions>>[number]

export function loadQuestions(db: Db, careerPathId: number) {
  return db.baselineQuestion.findMany({
    where: { careerPathId }, orderBy: { sortOrder: 'asc' },
    include: { skill: true, options: { orderBy: { sortOrder: 'asc' } } },
  })
}

export function loadLatestAttempt(db: Db, studentId: number, careerPathId: number) {
  return db.baselineAttempt.findFirst({ where: { studentId, careerPathId }, orderBy: { completedAt: 'desc' }, include: { answers: true } })
}

interface AttemptFacts {
  id: number; completedAt: Date; correctCount: number; questionCount: number
  answers: { questionId: number; selectedOptionId: number; isCorrect: boolean }[]
}

/** Builds the result view of an attempt: per-skill snapshot plus a question-by-question review. */
export function buildBaselineResult(attempt: AttemptFacts, questions: readonly BaselineQuestionRow[]): BaselineResultDto {
  const byId = new Map(questions.map((q) => [q.id, q]))
  const answered = attempt.answers
    .filter((a) => byId.has(a.questionId))
    .map((a) => ({ answer: a, question: byId.get(a.questionId)! }))
    .sort((a, b) => a.question.sortOrder - b.question.sortOrder)
  const groups = new Map<number, { name: string; correct: number; total: number }>()
  for (const x of answered) {
    const g = groups.get(x.question.skillId) ?? { name: x.question.skill.name, correct: 0, total: 0 }
    g.total++
    if (x.answer.isCorrect) g.correct++
    groups.set(x.question.skillId, g)
  }
  const skills: SkillSnapshotDto[] = [...groups]
    .map(([skillId, g]) => ({ skillId, skillName: g.name, correct: g.correct, total: g.total, signal: SkillSignalRules.classify(g.correct, g.total) }))
    .sort((a, b) => SkillSignal.numberOf(a.signal) - SkillSignal.numberOf(b.signal) || compareText(a.skillName, b.skillName))
  const review = answered.map((x) => ({
    questionId: x.question.id, prompt: x.question.prompt, skillName: x.question.skill.name, isCorrect: x.answer.isCorrect,
    selectedOption: x.question.options.find((o) => o.id === x.answer.selectedOptionId)?.text ?? '',
    correctOption: x.question.options.find((o) => o.isCorrect)!.text, explanation: x.question.explanation,
  }))
  return {
    attemptId: attempt.id, completedAt: attempt.completedAt, correctCount: attempt.correctCount, questionCount: attempt.questionCount,
    scorePercent: SkillSignalRules.percent(attempt.correctCount, attempt.questionCount), skills, review,
  }
}
