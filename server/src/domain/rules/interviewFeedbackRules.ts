import { escapeRegex } from './regexText.js'
import { SkillSignalRules } from './skillSignalRules.js'

const WordPattern = /(?<![\p{L}\p{N}_])[\p{L}\p{N}_'-]+(?![\p{L}\p{N}_])/gu
const WordBoundary = String.raw`\b`

/**
 * Simple keyword and length checks for practice answers. This is not AI grading and never blocks a student;
 * it only points at topics a fuller answer could cover.
 */
export const InterviewFeedbackRules = {
  ShortAnswerWords: 40,
  LongAnswerWords: 250,
  countWords(text: string): number {
    return (text.match(WordPattern) ?? []).length
  },
  /** Keywords that appear in the answer (case-insensitive, starting at a word boundary). */
  matchedKeywords(text: string, keywords: readonly string[]): string[] {
    return keywords.filter((k) => new RegExp(WordBoundary + escapeRegex(k), 'i').test(text))
  },
  /** Short, kind notes based on length and topic coverage. */
  notes(wordCount: number, matched: number, total: number): string[] {
    const notes: string[] = []
    if (wordCount < 40) notes.push('Your answer is quite short. Add a real example: the situation, what you did and the result.')
    else if (wordCount > 250) notes.push('Your answer is long. In an interview, aim for one or two minutes — keep the strongest example.')
    const coverage = SkillSignalRules.percent(matched, total)
    notes.push(coverage >= 60
      ? 'You covered most of the key topics for this question. Well done.'
      : 'Try to mention more of the key topics listed below — they are what interviewers usually listen for.')
    return notes
  },
}
