import { Roles } from '../../../domain/roles.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { Db, NewProfile } from '../../common/interfaces.js'
import type { RuleSet } from '../../common/validation.js'

/**
 * The editable details of any account. Only the fields of the account's role are used: students (StudentNo,
 * Programme, AcademicYear, Batch), lecturers (StaffNo, Designation, Department), partners (CompanyId, JobTitle),
 * admins (Designation) and the registrar (Designation, Office).
 */
export interface UserProfileInput {
  firstName: string | null
  lastName: string | null
  studentNo: string | null
  programme: string | null
  academicYear: number | null
  batch: string | null
  staffNo: string | null
  designation: string | null
  department: string | null
  companyId: number | null
  jobTitle: string | null
  office: string | null
}

export const MaxAcademicYear = 5

export const emptyProfileInput = (): UserProfileInput => ({
  firstName: null, lastName: null, studentNo: null, programme: null, academicYear: null, batch: null,
  staffNo: null, designation: null, department: null, companyId: null, jobTitle: null, office: null,
})

/** The rules for a profile; they depend on the role. */
export function profileRules(role: string) {
  return (r: RuleSet<UserProfileInput>) => {
    r.rule('FirstName', (x) => x.firstName).notEmpty().maximumLength(100)
    r.rule('LastName', (x) => x.lastName).notEmpty().maximumLength(100)
    switch (role) {
      case Roles.Student:
        r.rule('StudentNo', (x) => x.studentNo).notEmpty().withMessage('Enter the student number.').maximumLength(30)
        r.rule('Programme', (x) => x.programme).notEmpty().withMessage('Enter the degree programme.').maximumLength(150)
        r.rule('AcademicYear', (x) => x.academicYear).notNull().withMessage('Choose the academic year.').inclusiveBetween(1, MaxAcademicYear)
        r.rule('Batch', (x) => x.batch).notEmpty().withMessage('Enter the batch, e.g. 2024.1.').maximumLength(20)
        break
      case Roles.Lecturer:
        r.rule('StaffNo', (x) => x.staffNo).notEmpty().withMessage('Enter the staff number.').maximumLength(30)
        r.rule('Designation', (x) => x.designation).notEmpty().maximumLength(150)
        r.rule('Department', (x) => x.department).notEmpty().maximumLength(150)
        break
      case Roles.Industry:
        r.rule('CompanyId', (x) => x.companyId).notNull().withMessage('Choose the company.')
        r.rule('JobTitle', (x) => x.jobTitle).notEmpty().maximumLength(150)
        break
      case Roles.Admin:
        r.rule('Designation', (x) => x.designation).notEmpty().maximumLength(150)
        break
      case Roles.Registrar:
        r.rule('Designation', (x) => x.designation).notEmpty().maximumLength(150)
        r.rule('Office', (x) => x.office).notEmpty().maximumLength(150)
        break
    }
  }
}

/** A role profile ready to save: names plus the role's own fields, already trimmed. */
export interface ProfileData {
  firstName: string
  lastName: string
  profile: NewProfile
}

/** Copies the input onto a profile of the role; only the fields of that role are read. */
export function toProfileData(role: string, input: UserProfileInput): ProfileData {
  const names = { firstName: input.firstName!.trim(), lastName: input.lastName!.trim() }
  switch (role) {
    case Roles.Student:
      return { ...names, profile: { kind: 'Student', data: { studentNo: input.studentNo!.trim().toUpperCase(), programme: input.programme!.trim(), academicYear: input.academicYear!, batch: input.batch!.trim() } } }
    case Roles.Lecturer:
      return { ...names, profile: { kind: 'Lecturer', data: { staffNo: input.staffNo!.trim().toUpperCase(), designation: input.designation!.trim(), department: input.department!.trim() } } }
    case Roles.Industry:
      return { ...names, profile: { kind: 'Industry', data: { companyId: input.companyId!, jobTitle: input.jobTitle!.trim() } } }
    case Roles.Admin:
      return { ...names, profile: { kind: 'Admin', data: { designation: input.designation!.trim() } } }
    case Roles.Registrar:
      return { ...names, profile: { kind: 'Registrar', data: { designation: input.designation!.trim(), office: input.office!.trim() } } }
    default:
      throw new BusinessRuleError(`Unknown role '${role}'.`)
  }
}

/** The profile of any role for an account. */
export type AnyProfile =
  | { role: 'Student'; row: { id: number; firstName: string; lastName: string; email: string; studentNo: string; programme: string; academicYear: number; batch: string } }
  | { role: 'Lecturer'; row: { id: number; firstName: string; lastName: string; email: string; staffNo: string; designation: string; department: string } }
  | { role: 'Industry'; row: { id: number; firstName: string; lastName: string; email: string; companyId: number; jobTitle: string } }
  | { role: 'Admin'; row: { id: number; firstName: string; lastName: string; email: string; designation: string } }
  | { role: 'Registrar'; row: { id: number; firstName: string; lastName: string; email: string; designation: string; office: string } }

export const profileFullName = (p: AnyProfile) => `${p.row.firstName} ${p.row.lastName}`.trim()

export async function requireProfile(db: Db, userId: string): Promise<AnyProfile> {
  const student = await db.student.findUnique({ where: { userId } })
  if (student) return { role: 'Student', row: student }
  const lecturer = await db.lecturer.findUnique({ where: { userId } })
  if (lecturer) return { role: 'Lecturer', row: lecturer }
  const partner = await db.industryPartner.findUnique({ where: { userId } })
  if (partner) return { role: 'Industry', row: partner }
  const admin = await db.administrator.findUnique({ where: { userId } })
  if (admin) return { role: 'Admin', row: admin }
  const registrar = await db.registrar.findUnique({ where: { userId } })
  if (registrar) return { role: 'Registrar', row: registrar }
  throw NotFoundError.for('User', userId)
}

export function toInput(p: AnyProfile): UserProfileInput {
  const base = { ...emptyProfileInput(), firstName: p.row.firstName, lastName: p.row.lastName }
  switch (p.role) {
    case 'Student': return { ...base, studentNo: p.row.studentNo, programme: p.row.programme, academicYear: p.row.academicYear, batch: p.row.batch }
    case 'Lecturer': return { ...base, staffNo: p.row.staffNo, designation: p.row.designation, department: p.row.department }
    case 'Industry': return { ...base, companyId: p.row.companyId, jobTitle: p.row.jobTitle }
    case 'Admin': return { ...base, designation: p.row.designation }
    case 'Registrar': return { ...base, designation: p.row.designation, office: p.row.office }
  }
}

/** Student and staff numbers identify people outside the system, so they must stay unique; the company must exist. */
export async function ensureValidProfile(db: Db, data: ProfileData, existingId = 0): Promise<void> {
  const p = data.profile
  if (p.kind === 'Student' && (await db.student.count({ where: { studentNo: p.data.studentNo, id: { not: existingId } } })) > 0)
    throw new BusinessRuleError(`Student number ${p.data.studentNo} is already in use.`)
  if (p.kind === 'Lecturer' && (await db.lecturer.count({ where: { staffNo: p.data.staffNo, id: { not: existingId } } })) > 0)
    throw new BusinessRuleError(`Staff number ${p.data.staffNo} is already in use.`)
  if (p.kind === 'Industry' && (await db.company.count({ where: { id: p.data.companyId } })) === 0)
    throw NotFoundError.for('Company', p.data.companyId)
}

/** Saves edited details onto the existing profile row. */
export async function saveProfile(db: Db, existing: AnyProfile, data: ProfileData): Promise<void> {
  const names = { firstName: data.firstName, lastName: data.lastName }
  const id = existing.row.id
  switch (data.profile.kind) {
    case 'Student': await db.student.update({ where: { id }, data: { ...names, ...data.profile.data } }); break
    case 'Lecturer': await db.lecturer.update({ where: { id }, data: { ...names, ...data.profile.data } }); break
    case 'Industry': await db.industryPartner.update({ where: { id }, data: { ...names, ...data.profile.data } }); break
    case 'Admin': await db.administrator.update({ where: { id }, data: { ...names, ...data.profile.data } }); break
    case 'Registrar': await db.registrar.update({ where: { id }, data: { ...names, ...data.profile.data } }); break
  }
}
