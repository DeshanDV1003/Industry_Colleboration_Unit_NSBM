import { formatTimestamp } from '../../shared/dates.js'

/**
 * Serialises a result like the former API: camelCase properties (the DTOs are already camelCase), timestamps as
 * UTC ISO strings ending in "Z" with fractions of a second only when present. Date-only and time-only values are
 * formatted by the use cases ("yyyy-MM-dd", "HH:mm:ss") before they get here.
 */
export function toJson(value: unknown): string {
  return JSON.stringify(value === undefined ? null : value, function (this: Record<string, unknown>, key, v) {
    const raw = this[key]
    if (raw instanceof Date) return formatTimestamp(raw)
    return typeof v === 'bigint' ? Number(v) : v
  })
}
