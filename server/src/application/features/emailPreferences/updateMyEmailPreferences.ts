import { AuthenticationFailedError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { UpdateMyEmailPreferencesCommand } from './emailPreferencesDtos.js'

/** Turns e-mail updates and the weekly summary on or off for the signed-in person. Security alerts always send. */
export async function updateMyEmailPreferences(ctx: AppContext, command: UpdateMyEmailPreferencesCommand): Promise<void> {
  const userId = ctx.user.userId
  if (!userId) throw new AuthenticationFailedError('You are not signed in.')
  await ctx.db.emailPreference.upsert({ where: { userId }, create: { userId, ...command }, update: command })
}
