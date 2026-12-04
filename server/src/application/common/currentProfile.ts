import { Roles } from '../../domain/roles.js'
import { BusinessRuleError, ForbiddenError } from './errors.js'
import type { CurrentUser, Db } from './interfaces.js'

/** Resolves the role profile of the signed-in user, failing with 403 when the user has a different role. */
export async function currentStudent(db: Db, user: CurrentUser) {
  const student = user.userId ? await db.student.findUnique({ where: { userId: user.userId } }) : null
  if (!student) throw new ForbiddenError('Only students can use this feature.')
  return student
}

export async function currentPartner(db: Db, user: CurrentUser) {
  const partner = user.userId ? await db.industryPartner.findUnique({ where: { userId: user.userId } }) : null
  if (!partner) throw new ForbiddenError('Only industry partners can use this feature.')
  return partner
}

export async function currentLecturer(db: Db, user: CurrentUser) {
  const lecturer = user.userId ? await db.lecturer.findUnique({ where: { userId: user.userId } }) : null
  if (!lecturer) throw new ForbiddenError('Only lecturers can use this feature.')
  return lecturer
}

export async function currentAdministrator(db: Db, user: CurrentUser) {
  const admin = user.userId ? await db.administrator.findUnique({ where: { userId: user.userId } }) : null
  if (!admin) throw new ForbiddenError('Only Unit administrators can use this feature.')
  return admin
}

export async function currentRegistrar(db: Db, user: CurrentUser) {
  const registrar = user.userId ? await db.registrar.findUnique({ where: { userId: user.userId } }) : null
  if (!registrar) throw new ForbiddenError('Only the Assistant Registrar can use this feature.')
  return registrar
}

/** Unit admins see every company's content; a partner sees only their own company's. */
export async function ensureCompanyAccess(db: Db, user: CurrentUser, companyId: number): Promise<void> {
  if (user.role === Roles.Admin) return
  const partner = await currentPartner(db, user)
  if (partner.companyId !== companyId) throw new ForbiddenError('This item belongs to another company.')
}

/** The student's chosen career path id; fails when no path has been chosen yet. */
export function requireCareerPathId(student: { careerPathId: number | null }): number {
  if (student.careerPathId === null) throw new BusinessRuleError('Choose a career path first.')
  return student.careerPathId
}

export const fullName = (person: { firstName: string; lastName: string }) => `${person.firstName} ${person.lastName}`.trim()
