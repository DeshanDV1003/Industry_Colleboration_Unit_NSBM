import { ensureCompanyAccess } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { IndustryTaskDto } from './industryTaskDtos.js'
import { taskDetail } from './industryTaskQueries.js'

/** The complete task, including pattern checks. Visible to the authoring company and to Unit admins. */
export async function getIndustryTask(ctx: AppContext, id: number): Promise<IndustryTaskDto> {
  const t = await ctx.db.industryTask.findUnique({ where: { id }, select: { companyId: true } })
  if (!t) throw NotFoundError.for('Task', id)
  await ensureCompanyAccess(ctx.db, ctx.user, t.companyId)
  return (await taskDetail(ctx.db, id))!
}
