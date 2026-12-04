import { Roles } from '../../../domain/roles.js'
import { AuthenticationFailedError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { CurrentUserDto } from './authDtos.js'

const UnitName = 'Industry Collaboration Unit'

interface ProfileSummary { id: number; headline: string | null; organisation: string | null }

export async function getCurrentUser(ctx: AppContext): Promise<CurrentUserDto> {
  const userId = ctx.user.userId
  if (!userId) throw new AuthenticationFailedError('You are not signed in.')
  const user = await ctx.identity.findById(userId)
  if (!user) throw new AuthenticationFailedError('Your account is no longer active.')
  const profile = await loadProfile(ctx, user.userId, user.role)
  return {
    userId: user.userId, email: user.email, fullName: user.fullName, role: user.role,
    profileId: profile?.id ?? null, headline: profile?.headline ?? null, organisation: profile?.organisation ?? null,
  }
}

async function loadProfile(ctx: AppContext, userId: string, role: string): Promise<ProfileSummary | null> {
  const db = ctx.db
  switch (role) {
    case Roles.Student: {
      const s = await db.student.findUnique({ where: { userId } })
      return s && { id: s.id, headline: `${s.studentNo} · ${s.programme}`, organisation: `Batch ${s.batch}` }
    }
    case Roles.Lecturer: {
      const l = await db.lecturer.findUnique({ where: { userId } })
      return l && { id: l.id, headline: l.designation, organisation: l.department }
    }
    case Roles.Industry: {
      const p = await db.industryPartner.findUnique({ where: { userId }, include: { company: true } })
      return p && { id: p.id, headline: p.jobTitle, organisation: p.company.name }
    }
    case Roles.Admin: {
      const a = await db.administrator.findUnique({ where: { userId } })
      return a && { id: a.id, headline: a.designation, organisation: UnitName }
    }
    case Roles.Registrar: {
      const r = await db.registrar.findUnique({ where: { userId } })
      return r && { id: r.id, headline: r.designation, organisation: r.office }
    }
    default:
      return null
  }
}
