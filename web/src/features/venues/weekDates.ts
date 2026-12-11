import { addDaysIso as addDays, parseIsoDay as parse } from '@/lib/dates'

/** Week helpers on ISO "yyyy-mm-dd" days, built on the shared local-day helpers. */

/** The Monday of the week containing the day. */
export const mondayOf = (iso: string) => addDays(iso, -((parse(iso).getDay() + 6) % 7))

export const weekDays = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i))

const dayLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })
const rangeLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatDay = (iso: string) => dayLabel.format(parse(iso))
export const formatWeek = (monday: string) => `${rangeLabel.format(parse(monday))} – ${rangeLabel.format(parse(addDays(monday, 6)))}`
