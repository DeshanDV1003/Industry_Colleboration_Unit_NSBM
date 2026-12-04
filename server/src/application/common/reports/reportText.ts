import { formatDayMonthYear } from '../../../shared/dates.js'

/** Wording helpers shared by the reports. */
export const ReportText = {
  /** "InterviewInvited" → "Interview invited". */
  humanize(value: string): string {
    const words = value.replace(/(?<!^)([A-Z])/g, ' $1').trim()
    return words.length === 0 ? words : words[0] + words.slice(1).toLowerCase()
  },
  range: (from: Date, to: Date) => `${formatDayMonthYear(from)} – ${formatDayMonthYear(to)}`,
}
