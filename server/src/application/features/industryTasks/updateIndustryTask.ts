import { resubmission } from '../../../domain/entities/partnerContent.js'
import { currentPartner } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { ensureEditableBy } from '../../common/moderation.js'
import type { IndustryTaskInput } from './industryTaskDtos.js'
import { ensureTaskReferences, industryTaskData, validateIndustryTask } from './industryTaskInput.js'

/** Edits a pending or rejected task and sends it back to the review queue. */
export async function updateIndustryTask(ctx: AppContext, id: number, input: IndustryTaskInput | null): Promise<void> {
  await validateIndustryTask({ id, task: input })
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  const task = await db.industryTask.findUnique({ where: { id } })
  if (!task) throw NotFoundError.for('Task', id)
  ensureEditableBy(task, partner.companyId)
  await ensureTaskReferences(db, input!)
  await db.taskSkill.deleteMany({ where: { taskId: id } })
  await db.taskCheck.deleteMany({ where: { taskId: id } })
  await db.knowledgeQuestion.deleteMany({ where: { taskId: id } })
  await db.industryTask.update({ where: { id }, data: { ...industryTaskData(input!), ...resubmission() } })
}
