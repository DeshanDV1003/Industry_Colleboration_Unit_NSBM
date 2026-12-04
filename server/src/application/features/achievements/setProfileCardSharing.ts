import { ShareCodeRules } from '../../../domain/rules/shareCodeRules.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { profileCardSettings, type ProfileCardSettingsDto } from './achievementDtos.js'

/** Turns the public profile card on or off. Off by default; the student decides. The link stays the same when turned back on. */
export async function setProfileCardSharing(ctx: AppContext, share: boolean): Promise<ProfileCardSettingsDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  const slug = share ? student.profileCardSlug ?? ShareCodeRules.newProfileSlug() : student.profileCardSlug
  const updated = await ctx.db.student.update({ where: { id: student.id }, data: { shareProfileCard: share, profileCardSlug: slug } })
  return profileCardSettings(updated)
}
