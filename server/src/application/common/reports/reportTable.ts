import { formatDateOnly, formatTimeOnly } from '../../../shared/dates.js'
/** How a column's values are formatted in Excel and on screen. */
export type ReportColumnKind = 'Text' | 'Number' | 'Date' | 'Time' | 'Percent'

export interface ReportColumn {
  header: string
  kind: ReportColumnKind
}

/**
 * A report cell. Dates and times are tagged so the API can send them as "yyyy-MM-dd" / "HH:mm:ss" and the
 * spreadsheet can store them as real dates and times.
 */
export type ReportValue = string | number | boolean | null | { date: Date } | { time: Date }

/**
 * One report as a plain table, independent of output format: the web shows it and prints it, and the report
 * writer turns it into a spreadsheet. Each row has one value per column.
 */
export interface ReportTable {
  title: string
  subtitle: string
  columns: ReportColumn[]
  rows: ReportValue[][]
  /** Short machine name used for the file name, e.g. "hall-timetable". */
  fileStem: string
}

/** A generated file ready to download. */
export interface ReportFile {
  fileName: string
  contentType: string
  content: Buffer
}

export const col = (header: string, kind: ReportColumnKind = 'Text'): ReportColumn => ({ header, kind })
export const dateCell = (date: Date | null | undefined): ReportValue => (date ? { date } : null)
export const timeCell = (time: Date | null | undefined): ReportValue => (time ? { time } : null)

/** The table as the API sends it: date cells as "yyyy-MM-dd", time cells as "HH:mm:ss". */
export function reportTableWire(table: ReportTable) {
  const cell = (v: ReportValue) =>
    v !== null && typeof v === 'object' ? ('date' in v ? formatDateOnly(v.date) : formatTimeOnly(v.time)) : v
  return { title: table.title, subtitle: table.subtitle, columns: table.columns, rows: table.rows.map((r) => r.map(cell)), fileStem: table.fileStem }
}
