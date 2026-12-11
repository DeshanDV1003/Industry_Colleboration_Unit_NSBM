import { AuditActions } from '../../common/auditActions.js'
import type { AppContext } from '../../common/interfaces.js'
import { profileFullName, requireProfile } from '../users/userProfiles.js'
import { describeDevice, type SessionDto } from './sessionDtos.js'

/** The Unit admin sees where an account is signed in. */
export async function getUserSessions(ctx: AppContext, userId: string): Promise<SessionDto[]> {
  await requireProfile(ctx.db, userId)
  const sessions = await ctx.sessions.listActive(userId, ctx.user.sessionId)
  return sessions.map(({ userAgent, ...s }) => ({ ...s, device: describeDevice(userAgent) }))
}

/** The Unit admin signs an account out everywhere, e.g. after a lost laptop. The person can sign in again. */
export async function revokeUserSessions(ctx: AppContext, userId: string): Promise<{ signedOut: number }> {
  const profile = await requireProfile(ctx.db, userId)
  const signedOut = await ctx.sessions.revokeAll(userId, 'signed-out-by-admin', userId === ctx.user.userId ? ctx.user.sessionId : null)
  await ctx.audit.record('Security', AuditActions.SessionsRevoked,
    `Signed ${profileFullName(profile)} out everywhere (${signedOut} session${signedOut === 1 ? '' : 's'})`, 'User', profile.row.email)
  return { signedOut }
}
