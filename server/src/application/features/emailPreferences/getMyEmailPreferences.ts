import { AuthenticationFailedError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { EmailPreferencesDto } from './emailPreferencesDtos.js'

/** The signed-in person's e-mail choices; the defaults (everything on) until they change them. */
export async function getMyEmailPreferences(ctx: AppContext): Promise<EmailPreferencesDto> {
  const userId = ctx.user.userId
  if (!userId) throw new AuthenticationFailedError('You are not signed in.')
  const saved = await ctx.db.emailPreference.findUnique({ where: { userId } })
  return { notificationsByEmail: saved?.notificationsByEmail ?? true, weeklyDigestByEmail: saved?.weeklyDigestByEmail ?? true, emailEnabled: ctx.emailSender.isEnabled }
}
