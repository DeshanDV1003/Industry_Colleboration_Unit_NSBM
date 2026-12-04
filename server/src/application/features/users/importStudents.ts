import { Roles } from '../../../domain/roles.js'
import { AuditActions } from '../../common/auditActions.js'
import { BusinessRuleError, ValidationError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { notifyWelcome } from '../../common/notifications.js'
import { PasswordRules } from '../../common/passwordRules.js'
import { validator } from '../../common/validation.js'
import { StudentCsv, type StudentCsvRow } from './studentCsv.js'
import type { StudentImportResultDto, StudentImportRowError } from './userDtos.js'
import { emptyProfileInput, ensureValidProfile, MaxAcademicYear, profileRules, toProfileData, type UserProfileInput } from './userProfiles.js'

/**
 * Opens accounts for a cohort from CSV text, all with the same temporary password. Valid rows are created;
 * every other row is reported with its reason, so the admin can fix and re-import just those.
 */
export interface ImportStudentsCommand {
  csv: string | null
  temporaryPassword: string | null
}

export const MaxCsvLength = 200_000
export const MaxRows = 500

const validate = validator<ImportStudentsCommand>((r) => {
  r.rule('Csv', (x) => x.csv).notEmpty().withMessage('Paste or choose a CSV file.').maximumLength(MaxCsvLength)
  PasswordRules.apply(r.rule('TemporaryPassword', (x) => x.temporaryPassword))
})

const parseYear = (text: string) => (/^\s*[+-]?\d+\s*$/.test(text) ? Number(text) : null)

export const toInput = (row: StudentCsvRow): UserProfileInput => ({
  ...emptyProfileInput(), firstName: row.firstName, lastName: row.lastName, studentNo: row.studentNo, programme: row.programme,
  academicYear: parseYear(row.academicYear), batch: row.batch,
})

/** The same rules a single student account gets, applied to one CSV row. */
export const validateRow = validator<StudentCsvRow>((r) => {
  r.rule('Email', (x) => x.email).notEmpty().emailAddress().maximumLength(256)
  r.rule('AcademicYear', (x) => x.academicYear)
    .must((y) => { const n = parseYear(y); return n !== null && n >= 1 && n <= MaxAcademicYear })
    .withMessage(`AcademicYear must be a number from 1 to ${MaxAcademicYear}.`)
  r.when((x) => parseYear(x.academicYear) !== null, (w) => w.child('Student', (x) => toInput(x), profileRules(Roles.Student)))
})

export async function importStudents(ctx: AppContext, command: ImportStudentsCommand): Promise<StudentImportResultDto> {
  await validate(command)
  const parsed = StudentCsv.parse(command.csv!)
  if (parsed.error !== null) throw new BusinessRuleError(parsed.error)
  if (parsed.rows.length === 0) throw new BusinessRuleError('The file has a header but no students.')
  if (parsed.rows.length > MaxRows) throw new BusinessRuleError(`Import at most ${MaxRows} students at a time.`)

  const errors: StudentImportRowError[] = []
  let created = 0
  const seen = new Set<string>()
  for (const row of parsed.rows) {
    const problem = await tryCreate(ctx, row, command.temporaryPassword!, seen)
    if (problem === null) created++
    else errors.push({ row: row.row, studentNo: row.studentNo.trim().length === 0 ? null : row.studentNo, message: problem })
  }
  await ctx.audit.record('Accounts', AuditActions.StudentsImported,
    `Imported ${created} student account${created === 1 ? '' : 's'} from CSV (${errors.length} row${errors.length === 1 ? '' : 's'} not imported)`)
  return { created, errors }
}

/** Creates one student; returns why it could not be created, or null on success. */
async function tryCreate(ctx: AppContext, row: StudentCsvRow, password: string, seen: Set<string>): Promise<string | null> {
  try {
    await validateRow(row)
  } catch (e) {
    if (e instanceof ValidationError) return Object.values(e.errors)[0][0]
    throw e
  }
  const noKey = 'no:' + row.studentNo.toLowerCase()
  const mailKey = 'mail:' + row.email.toLowerCase()
  const duplicate = seen.has(noKey) || seen.has(mailKey)
  seen.add(noKey)
  if (!duplicate) seen.add(mailKey)
  if (duplicate) return 'This student appears more than once in the file.'
  const data = toProfileData(Roles.Student, toInput(row))
  try {
    await ensureValidProfile(ctx.db, data)
    const email = row.email.trim().toLowerCase()
    const userId = await ctx.identity.createAccount({ role: Roles.Student, email, firstName: data.firstName, lastName: data.lastName, password }, data.profile)
    await notifyWelcome(ctx.db, userId, data.firstName, email)
    return null
  } catch (e) {
    if (e instanceof BusinessRuleError) return e.message
    if (e instanceof ValidationError) return Object.values(e.errors).flat().join(' ')
    throw e
  }
}
