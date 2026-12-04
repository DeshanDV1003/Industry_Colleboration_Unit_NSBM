/** One student row from an import file, before validation. */
export interface StudentCsvRow {
  row: number
  studentNo: string
  firstName: string
  lastName: string
  email: string
  programme: string
  academicYear: string
  batch: string
}

export const StudentCsvColumns = ['StudentNo', 'FirstName', 'LastName', 'Email', 'Programme', 'AcademicYear', 'Batch'] as const

/**
 * Reads the student import format: a header row with the columns below (any order, case ignored), then one student
 * per line. Commas inside a value need double quotes, as spreadsheet programs write them. Pure, so it is unit tested.
 */
export const StudentCsv = {
  parse(text: string): { rows: StudentCsvRow[]; error: string | null } {
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
      .map((line, i) => ({ row: i + 1, line }))
      .filter((l) => l.line.trim().length > 0)
    if (lines.length === 0) return { rows: [], error: 'The file is empty.' }
    const header = this.splitLine(lines[0].line).map((h) => h.trim())
    const missing = StudentCsvColumns.filter((c) => !header.some((h) => h.toLowerCase() === c.toLowerCase()))
    if (missing.length > 0) return { rows: [], error: `The header row is missing: ${missing.join(', ')}.` }
    const at = Object.fromEntries(StudentCsvColumns.map((c) => [c, header.findIndex((h) => h.toLowerCase() === c.toLowerCase())])) as Record<string, number>
    const rows = lines.slice(1).map((l) => {
      const cells = this.splitLine(l.line)
      const cell = (column: string) => (at[column] < cells.length ? cells[at[column]].trim() : '')
      return {
        row: l.row, studentNo: cell('StudentNo'), firstName: cell('FirstName'), lastName: cell('LastName'), email: cell('Email'),
        programme: cell('Programme'), academicYear: cell('AcademicYear'), batch: cell('Batch'),
      }
    })
    return { rows, error: null }
  },

  /** Splits one CSV line, honouring double quotes and "" as an escaped quote. */
  splitLine(line: string): string[] {
    const cells: string[] = []
    let cell = ''
    let quoted = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (quoted) {
        if (c === '"' && line[i + 1] === '"') { cell += '"'; i++ }
        else if (c === '"') quoted = false
        else cell += c
      } else if (c === '"') quoted = true
      else if (c === ',') { cells.push(cell); cell = '' }
      else cell += c
    }
    cells.push(cell)
    return cells
  },
}
