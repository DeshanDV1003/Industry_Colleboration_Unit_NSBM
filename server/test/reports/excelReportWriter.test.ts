import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import { col, dateCell, timeCell, type ReportFile, type ReportTable } from '../../src/application/common/reports/reportTable.js'
import { ReportText } from '../../src/application/common/reports/reportText.js'
import { ExcelReportWriter } from '../../src/infrastructure/reports/excelReportWriter.js'
import { dateOnly, timeOnly } from '../../src/shared/dates.js'

const GeneratedAt = new Date(Date.UTC(2026, 10, 25, 9, 30))
const Table: ReportTable = {
  title: 'Hall timetable', subtitle: '25 Nov 2026 – 22 Dec 2026', fileStem: 'hall-timetable',
  columns: [col('Date', 'Date'), col('From', 'Time'), col('Venue'), col('Attendees', 'Number'), col('Overlap', 'Percent'), col('Attended')],
  rows: [
    [dateCell(dateOnly(2026, 11, 30)), timeCell(timeOnly(9)), 'LH-101 · Lecture Hall 101', 2, 75, true],
    [dateCell(dateOnly(2026, 12, 1)), timeCell(timeOnly(13)), 'LAB-01 · Computer Lab 01', 40, null, false],
  ],
}

async function sheet(file: ReportFile) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(file.content as unknown as ArrayBuffer)
  return workbook.worksheets[0]
}

describe('excel report writer', () => {
  it('names the file after the report and day', async () => {
    const file = await new ExcelReportWriter().writeExcel(Table, GeneratedAt)
    expect(file.fileName).toBe('hall-timetable-2026-11-25.xlsx')
    expect(file.contentType.startsWith('application/vnd.openxmlformats')).toBe(true)
  })
  it('writes title, header and typed cells', async () => {
    const s = await sheet(await new ExcelReportWriter().writeExcel(Table, GeneratedAt))
    expect(s.getCell(1, 1).value).toBe('Hall timetable')
    expect(String(s.getCell(2, 1).value)).toContain('25 Nov 2026 – 22 Dec 2026')
    expect(s.getCell(4, 3).value).toBe('Venue')
    expect(s.getCell(5, 1).value).toEqual(dateOnly(2026, 11, 30))
    // A time is stored as a fraction of a day (09:00 = 0.375); ExcelJS reads it back as that time on Excel's day zero.
    expect(s.getCell(5, 2).value).toEqual(new Date(Date.UTC(1899, 11, 30, 9)))
    expect(s.getCell(5, 2).numFmt).toBe('hh:mm')
    expect(s.getCell(5, 4).value).toBe(2)
    expect(s.getCell(5, 5).value).toBeCloseTo(0.75, 3)
    expect(s.getCell(5, 6).value).toBe('Yes')
    expect(s.getCell(6, 5).value).toBeNull()
  })
  it('header stays visible and filterable', async () => {
    const s = await sheet(await new ExcelReportWriter().writeExcel(Table, GeneratedAt))
    expect(s.views[0]).toMatchObject({ state: 'frozen', ySplit: 4 })
    expect(s.autoFilter).toBeTruthy()
  })
  it('an empty report still opens', async () => {
    const s = await sheet(await new ExcelReportWriter().writeExcel({ ...Table, rows: [] }, GeneratedAt))
    expect(s.getCell(4, 3).value).toBe('Venue')
  })
  it.each([['InterviewInvited', 'Interview invited'], ['Submitted', 'Submitted'], ['IndustryEvent', 'Industry event']])('enum value %s reads as words', (value, expected) => {
    expect(ReportText.humanize(value)).toBe(expected)
  })
})
