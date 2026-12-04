import { Roles } from '../../../domain/roles.js'
import type { AppContext } from '../../common/interfaces.js'
import type { UserDetailDto, UserDto, UserOptionsDto } from './userDtos.js'
import { NotFoundError } from '../../common/errors.js'
import { requireProfile, toInput } from './userProfiles.js'

import { compareText } from '../../../shared/text.js'
export { compareText }

/** Every account, optionally narrowed to one role and a search on name, e-mail or number. Active first, then by name. */
export async function getUsers(ctx: AppContext, role: string | null, search: string | null): Promise<UserDto[]> {
  const db = ctx.db
  const wants = (r: string) => !role || role === r
  const rows: Omit<UserDto, 'isActive'>[] = []
  const name = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`
  if (wants(Roles.Student))
    rows.push(...(await db.student.findMany()).map((s) => ({ userId: s.userId, role: Roles.Student, fullName: name(s), email: s.email, summary: `${s.studentNo} · ${s.programme} · Year ${s.academicYear}` })))
  if (wants(Roles.Lecturer))
    rows.push(...(await db.lecturer.findMany()).map((l) => ({ userId: l.userId, role: Roles.Lecturer, fullName: name(l), email: l.email, summary: `${l.staffNo} · ${l.designation}` })))
  if (wants(Roles.Industry))
    rows.push(...(await db.industryPartner.findMany({ include: { company: true } })).map((p) => ({ userId: p.userId, role: Roles.Industry, fullName: name(p), email: p.email, summary: `${p.jobTitle} · ${p.company.name}` })))
  if (wants(Roles.Admin))
    rows.push(...(await db.administrator.findMany()).map((a) => ({ userId: a.userId, role: Roles.Admin, fullName: name(a), email: a.email, summary: a.designation })))
  if (wants(Roles.Registrar))
    rows.push(...(await db.registrar.findMany()).map((r) => ({ userId: r.userId, role: Roles.Registrar, fullName: name(r), email: r.email, summary: r.designation })))
  const term = search?.trim().toLowerCase() ?? ''
  const statuses = await ctx.identity.getAccountStatuses()
  return rows
    .filter((r) => term.length === 0 || r.fullName.toLowerCase().includes(term) || r.email.toLowerCase().includes(term) || r.summary.toLowerCase().includes(term))
    .map((r) => ({ userId: r.userId, role: r.role, fullName: r.fullName, email: r.email, isActive: statuses.get(r.userId)?.isActive ?? false, summary: r.summary }))
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || compareText(a.fullName, b.fullName))
}

/** One account with its editable details. */
export async function getUser(ctx: AppContext, userId: string): Promise<UserDetailDto> {
  const account = (await ctx.identity.getAccountStatuses()).get(userId)
  if (!account) throw NotFoundError.for('User', userId)
  const profile = await requireProfile(ctx.db, userId)
  return { userId: account.userId, role: account.role, email: account.email, isActive: account.isActive, profile: toInput(profile) }
}

export async function getUserOptions(ctx: AppContext): Promise<UserOptionsDto> {
  const companies = (await ctx.db.company.findMany({ select: { id: true, name: true } })).sort((a, b) => compareText(a.name, b.name))
  const programmes = [...new Set((await ctx.db.student.findMany({ select: { programme: true } })).map((s) => s.programme))].sort(compareText)
  return { companies, programmes }
}
