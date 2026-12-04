import ExcelJS from 'exceljs'
import type { ReportFileWriter } from '../../application/common/interfaces.js'
import type { ReportFile, ReportTable, ReportValue } from '../../application/common/reports/reportTable.js'
import { formatDateOnly, formatDayMonthYearTime } from '../../shared/dates.js'

const ContentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const HeaderFill = 'FF0B7A43'
const HeaderRow = 4

/** Excel sheet names are at most 31 characters and cannot contain : \ / ? * [ ]. */
const sheetName = (title: string) => title.replace(/[:\\/?*[\]]/g, '').slice(0, 31)

const display = (value: ReportValue): string => {
  if (value === null) return ''
  if (typeof value === 'object') return 'date' in value ? formatDateOnly(value.date) : '00:00'
  return String(value)
}

/**
 * Writes a report as an .xlsx workbook: title and subtitle, a frozen, filterable header row in NSBM green, and typed
 * cells (real dates, times and numbers, so Excel can sort and sum them).
 */
export class ExcelReportWriter implements ReportFileWriter {
  async writeExcel(table: ReportTable, generatedAt: Date): Promise<ReportFile> {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'NSBM Industry Collaboration Unit'
    const sheet = workbook.addWorksheet(sheetName(table.title), { views: [{ state: 'frozen', ySplit: HeaderRow }] })

    sheet.getCell(1, 1).value = table.title
    sheet.getCell(1, 1).font = { bold: true, size: 14 }
    sheet.getCell(2, 1).value = `${table.subtitle} · Generated ${formatDayMonthYearTime(generatedAt)} UTC · NSBM Industry Collaboration Unit`
    sheet.getCell(2, 1).font = { color: { argb: 'FF808080' } }

    table.columns.forEach((column, c) => {
      const cell = sheet.getCell(HeaderRow, c + 1)
      cell.value = column.header
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HeaderFill } }
    })

    table.rows.forEach((row, r) => {
      table.columns.forEach((column, c) => {
        const cell = sheet.getCell(HeaderRow + 1 + r, c + 1)
        const value = row[c]
        if (value === null || value === undefined) return
        if (typeof value === 'object' && 'date' in value) {
          cell.value = value.date
          cell.numFmt = 'd mmm yyyy'
        } else if (typeof value === 'object' && 'time' in value) {
          const t = value.time
          cell.value = (t.getUTCHours() * 3600 + t.getUTCMinutes() * 60 + t.getUTCSeconds()) / 86400
          cell.numFmt = 'hh:mm'
        } else if (typeof value === 'number' && column.kind === 'Percent') {
          cell.value = value / 100
          cell.numFmt = '0%'
        } else if (typeof value === 'number') {
          cell.value = value
        } else if (typeof value === 'boolean') {
          cell.value = value ? 'Yes' : 'No'
        } else {
          cell.value = String(value)
        }
      })
    })

    if (table.rows.length > 0) sheet.autoFilter = { from: { row: HeaderRow, column: 1 }, to: { row: HeaderRow + table.rows.length, column: table.columns.length } }

    // Column widths fit the header and rows, between 8 and 60 characters.
    table.columns.forEach((column, c) => {
      const longest = Math.max(column.header.length, ...table.rows.map((row) => display(row[c] ?? null).length))
      sheet.getColumn(c + 1).width = Math.min(60, Math.max(8, longest + 2))
    })

    const content = Buffer.from(await workbook.xlsx.writeBuffer())
    return { fileName: `${table.fileStem}-${formatDateOnly(generatedAt)}.xlsx`, contentType: ContentType, content }
  }
}
