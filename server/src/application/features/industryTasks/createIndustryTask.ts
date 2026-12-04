import { currentPartner, fullName } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { adminUserIds, notify } from '../../common/notifications.js'
import type { IndustryTaskInput } from './industryTaskDtos.js'
import { ensureTaskReferences, industryTaskData, validateIndustryTask } from './industryTaskInput.js'

/** Creates a task for the partner's company. It starts as Pending until a Unit admin reviews it. */
export async function createIndustryTask(ctx: AppContext, input: IndustryTaskInput | null): Promise<{ id: number }> {
  await validateIndustryTask({ task: input })
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  await ensureTaskReferences(db, input!)
  const task = await db.industryTask.create({ data: { ...industryTaskData(input!), companyId: partner.companyId, authorPartnerId: partner.id, status: 'Pending' } })
  await notify(db, await adminUserIds(db), 'ContentSubmitted', `New industry task to review: ${task.title}`,
    `${fullName(partner)} submitted it for approval.`, NotificationLinks.TaskApprovals, ctx.clock.utcNow())
  return { id: task.id }
}
