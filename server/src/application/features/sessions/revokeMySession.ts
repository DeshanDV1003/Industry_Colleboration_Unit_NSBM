import { AuditActions } from '../../common/auditActions.js'
import { AuthenticationFailedError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'

/** Signs one of your own sessions out (for example a computer you forgot to sign out of). */
export async function revokeMySession(ctx: AppContext, sessionId: string): Promise<void> {
  if (!ctx.user.userId) throw new AuthenticationFailedError('You are not signed in.')
  if (!(await ctx.sessions.revoke(ctx.user.userId, sessionId, 'signed-out-by-owner'))) throw NotFoundError.for('Session', sessionId)
  await ctx.audit.record('Security', AuditActions.SessionRevoked, 'Signed out one of their other sessions', 'Session', sessionId)
}

/** Signs out everywhere except the session making the request. */
export async function revokeMyOtherSessions(ctx: AppContext): Promise<{ signedOut: number }> {
  if (!ctx.user.userId) throw new AuthenticationFailedError('You are not signed in.')
  const signedOut = await ctx.sessions.revokeAll(ctx.user.userId, 'signed-out-by-owner', ctx.user.sessionId)
  if (signedOut > 0)
    await ctx.audit.record('Security', AuditActions.SessionsRevoked, `Signed out of ${signedOut} other session${signedOut === 1 ? '' : 's'}`)
  return { signedOut }
}
