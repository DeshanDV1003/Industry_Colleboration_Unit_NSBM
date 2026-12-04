import { currentPartner } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { IndustryTaskListItemDto } from './industryTaskDtos.js'
import { taskListItems } from './industryTaskQueries.js'

/** All tasks authored by the signed-in partner's company, newest first, with their review status. */
export async function getCompanyTasks(ctx: AppContext): Promise<IndustryTaskListItemDto[]> {
  const partner = await currentPartner(ctx.db, ctx.user)
  return taskListItems(ctx.db, { companyId: partner.companyId }, { createdAt: 'desc' })
}
