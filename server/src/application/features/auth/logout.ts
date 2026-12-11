import { AuditActions } from '../../common/auditActions.js'
import type { AppContext } from '../../common/interfaces.js'

/** Ends the session the request came in on. Signing out twice is harmless. */
export async function logout(ctx: AppContext): Promise<void> {
  const { userId, sessionId } = ctx.user
  if (!userId || !sessionId) return
  if (await ctx.sessions.revoke(userId, sessionId, 'signed-out'))
    await ctx.audit.record('Security', AuditActions.SignedOut, 'Signed out')
}
