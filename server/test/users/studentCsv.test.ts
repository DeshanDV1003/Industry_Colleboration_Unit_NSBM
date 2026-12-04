import { describe, expect, it } from 'vitest'
import { StudentCsv } from '../../src/application/features/users/studentCsv.js'
import { validateRow } from '../../src/application/features/users/importStudents.js'

const Header = 'StudentNo,FirstName,LastName,Email,Programme,AcademicYear,Batch'

describe('student csv', () => {
  it('reads rows under the header', () => {
    const result = StudentCsv.parse(`${Header}\nS1,Ayesha,Fonseka,a@x.lk,BSc SE,1,2026.1\nS2,Kasun,R,k@x.lk,BSc CS,2,2025.1`)
    expect(result.error).toBeNull()
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0]).toEqual({ row: 2, studentNo: 'S1', firstName: 'Ayesha', lastName: 'Fonseka', email: 'a@x.lk', programme: 'BSc SE', academicYear: '1', batch: '2026.1' })
    expect(result.rows[1].row).toBe(3)
  })
  it('columns can come in any order and case', () => {
    const result = StudentCsv.parse('email,STUDENTNO,batch,academicyear,programme,lastname,firstname\na@x.lk,S1,2026.1,1,BSc SE,Fonseka,Ayesha')
    expect(result.rows[0].studentNo).toBe('S1')
    expect(result.rows[0].firstName).toBe('Ayesha')
  })
  it('quoted values keep commas and escaped quotes', () => {
    expect(StudentCsv.splitLine('"BSc (Hons), ""Top"" SE",1')).toEqual(['BSc (Hons), "Top" SE', '1'])
  })
  it('windows line endings and blank lines are fine', () => {
    const result = StudentCsv.parse(`${Header}\r\n\r\nS1,A,B,a@x.lk,P,1,2026.1\r\n`)
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].row).toBe(3)
  })
  it('missing columns are named', () => {
    const result = StudentCsv.parse('StudentNo,FirstName,Email\nS1,A,a@x.lk')
    expect(result.error).toContain('LastName')
    expect(result.error).toContain('Batch')
  })
  it('empty text is an error', () => expect(StudentCsv.parse('  \n ').error).not.toBeNull())
  it.each([['S1', 'a@x.lk', '1', true], ['S1', 'not-an-email', '1', false], ['S1', 'a@x.lk', 'nine', false], ['S1', 'a@x.lk', '6', false], ['', 'a@x.lk', '1', false]])(
    'rows get the single account rules (%s, %s, %s)', async (studentNo, email, year, valid) => {
      const row = { row: 2, studentNo, firstName: 'A', lastName: 'B', email, programme: 'BSc SE', academicYear: year, batch: '2026.1' }
      const ok = await validateRow(row).then(() => true, () => false)
      expect(ok).toBe(valid)
    })
})
