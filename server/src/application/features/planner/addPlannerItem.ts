import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { plannerItemData, validatePlannerItem, type PlannerItemInput } from './plannerItems.js'

/** Adds a goal, task or deadline — for example from a skill gap or interview practice. */
export async function addPlannerItem(ctx: AppContext, item: PlannerItemInput | null): Promise<{ id: number }> {
  await validatePlannerItem({ item })
  const student = await currentStudent(ctx.db, ctx.user)
  const created = await ctx.db.plannerItem.create({ data: { studentId: student.id, ...plannerItemData(item!) } })
  return { id: created.id }
}
