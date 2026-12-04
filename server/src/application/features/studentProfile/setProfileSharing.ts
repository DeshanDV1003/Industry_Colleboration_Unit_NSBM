import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'

/** Opts the student in or out of letting partner companies view their profile evidence. */
export async function setProfileSharing(ctx: AppContext, share: boolean): Promise<void> {
  const student = await currentStudent(ctx.db, ctx.user)
  await ctx.db.student.update({ where: { id: student.id }, data: { shareProfileWithPartners: share } })
}
