import { AuthenticationFailedError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { describeDevice, type SessionDto } from './sessionDtos.js'

/** The signed-in person's active sessions, this one marked as current. */
export async function getMySessions(ctx: AppContext): Promise<SessionDto[]> {
  if (!ctx.user.userId) throw new AuthenticationFailedError('You are not signed in.')
  const sessions = await ctx.sessions.listActive(ctx.user.userId, ctx.user.sessionId)
  return sessions.map(({ userAgent, ...s }) => ({ ...s, device: describeDevice(userAgent) }))
}
