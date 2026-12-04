/**
 * Calendar dates and clock times. A date-only value travels as "yyyy-MM-dd" and is held as a Date at UTC midnight
 * (the database DATE type). A time-only value travels as "HH:mm:ss" and is held as a Date on 1970-01-01 UTC
 * (the database TIME type). Timestamps are always UTC.
 */
const MonthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MonthsLong = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DaysLong = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

/** The UTC calendar day of a timestamp, as a date-only value. */
export function dateOnlyOf(at: Date): Date {
  return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate()))
}

export function dateOnly(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day))
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000)
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime())
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d
}

export function addMinutes(at: Date, minutes: number): Date {
  return new Date(at.getTime() + minutes * 60_000)
}

export function addHours(at: Date, hours: number): Date {
  return new Date(at.getTime() + hours * 3_600_000)
}

/** "2026-03-14" */
export function formatDateOnly(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export function formatDateOnlyOrNull(date: Date | null | undefined): string | null {
  return date ? formatDateOnly(date) : null
}

/** Parses "yyyy-MM-dd" (an ISO timestamp is cut to its date). Returns undefined when it is not a real date. */
export function parseDateOnly(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(value.trim())
  if (!match) return undefined
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = dateOnly(y, m, d)
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : undefined
}

/** A time-only value from hours and minutes. */
export function timeOnly(hours: number, minutes = 0, seconds = 0): Date {
  return new Date(Date.UTC(1970, 0, 1, hours, minutes, seconds))
}

/** Parses "HH:mm" or "HH:mm:ss". */
export function parseTimeOnly(value: string): Date | undefined {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(value.trim())
  if (!match) return undefined
  const [h, m, s] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)]
  if (h > 23 || m > 59 || s > 59) return undefined
  return timeOnly(h, m, s)
}

/** "HH:mm:ss", as the API sends times. */
export function formatTimeOnly(time: Date): string {
  return `${pad(time.getUTCHours())}:${pad(time.getUTCMinutes())}:${pad(time.getUTCSeconds())}`
}

/** "HH:mm", for sentences. */
export function clock(time: Date): string {
  return `${pad(time.getUTCHours())}:${pad(time.getUTCMinutes())}`
}

/** Minutes since midnight, for comparing time-only values. */
export function minutesOf(time: Date): number {
  return time.getUTCHours() * 60 + time.getUTCMinutes() + time.getUTCSeconds() / 60
}

/** "14 Mar 2026" (.NET "d MMM yyyy"). */
export function formatDayMonthYear(date: Date): string {
  return `${date.getUTCDate()} ${MonthsShort[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/** "14 March 2026" (.NET "d MMMM yyyy"). */
export function formatLongDate(date: Date): string {
  return `${date.getUTCDate()} ${MonthsLong[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/** "14 Mar" (.NET "d MMM"). */
export function formatDayMonth(date: Date): string {
  return `${date.getUTCDate()} ${MonthsShort[date.getUTCMonth()]}`
}

/** "Saturday" */
export function dayName(date: Date): string {
  return DaysLong[date.getUTCDay()]
}

/** "14 Mar 2026 09:30" (.NET "d MMM yyyy HH:mm"), in UTC. */
export function formatDayMonthYearTime(at: Date): string {
  return `${formatDayMonthYear(at)} ${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}`
}

/** Whole days from a to b (both date-only). */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getTime() === b.getTime()
}

/** Day of week with Monday = 0 ... Sunday = 6. */
export function isoWeekdayIndex(date: Date): number {
  return (date.getUTCDay() + 6) % 7
}

/** Monday 00:00 of the week the date is in. */
export function weekStart(date: Date): Date {
  return addDays(dateOnlyOf(date), -isoWeekdayIndex(date))
}

/** "Sat 14 Mar 2026" (.NET "ddd d MMM yyyy"). */
export function formatWeekdayDate(date: Date): string {
  return `${DaysLong[date.getUTCDay()].slice(0, 3)} ${formatDayMonthYear(date)}`
}

/** .NET's DateOnly.MinValue (0001-01-01): what a missing non-nullable date bound to in the former API. */
export const MinDateOnly = new Date('0001-01-01T00:00:00Z')

/** An instant as the former API wrote it: UTC ISO 8601, fractions of a second only when present ("2026-11-25T09:30:00Z", "…00.25Z"). */
export function formatTimestamp(at: Date): string {
  return at.toISOString().replace(/\.(\d*?)0*Z$/, (_m, digits: string) => (digits ? `.${digits}Z` : 'Z'))
}
