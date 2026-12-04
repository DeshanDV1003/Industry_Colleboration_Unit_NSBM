import { InterviewFeedbackRules } from '../../../domain/rules/interviewFeedbackRules.js'
import { SkillSignalRules } from '../../../domain/rules/skillSignalRules.js'
import type { AnswerFeedbackDto } from './interviewDtos.js'

const Separator = ';'

/** A question's keywords, stored as one ";"-separated text. */
export const keywordList = (keywords: string) => keywords.split(Separator).map((k) => k.trim()).filter((k) => k.length > 0)
export const joinKeywords = (keywords: readonly string[]) => keywords.join(Separator)

interface AnswerFacts { id: number; text: string; inputMode: string; answeredAt: Date; wordCount: number; matchedKeywords: string }

export function buildFeedback(answer: AnswerFacts, question: { keywords: string }): AnswerFeedbackDto {
  const all = keywordList(question.keywords)
  const matched = answer.matchedKeywords.split(Separator).filter((k) => k.length > 0)
  const lower = new Set(matched.map((m) => m.toLowerCase()))
  const missing = [...new Map(all.filter((k) => !lower.has(k.toLowerCase())).map((k) => [k.toLowerCase(), k])).values()]
  return {
    answerId: answer.id, text: answer.text, inputMode: answer.inputMode, answeredAt: answer.answeredAt, wordCount: answer.wordCount,
    matchedTopics: matched, topicsToConsider: missing, coveragePercent: SkillSignalRules.percent(matched.length, all.length),
    notes: InterviewFeedbackRules.notes(answer.wordCount, matched.length, all.length),
  }
}

/** The latest answer per question. */
export function latestByQuestion<T extends { questionId: number; answeredAt: Date }>(answers: readonly T[]): Map<number, T> {
  const latest = new Map<number, T>()
  for (const a of answers) {
    const seen = latest.get(a.questionId)
    if (!seen || a.answeredAt > seen.answeredAt) latest.set(a.questionId, a)
  }
  return latest
}
