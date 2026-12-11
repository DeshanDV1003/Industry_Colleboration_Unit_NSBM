/**
 * ISO "yyyy-mm-dd" day helpers. They work in local calendar days and never go through UTC, so a day never shifts
 * by one near midnight. Feature-specific views (weeks, month grids) build on these.
 */

/** A local Date at midnight for an ISO day. */
export const parseIsoDay = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** The ISO day of a local Date. */
export const toIsoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const todayIso = () => toIsoDay(new Date())

export const addDaysIso = (iso: string, days: number) => {
  const date = parseIsoDay(iso)
  date.setDate(date.getDate() + days)
  return toIsoDay(date)
}
