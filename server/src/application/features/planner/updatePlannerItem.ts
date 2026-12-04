import type { AppContext } from '../../common/interfaces.js'
import { ownPlannerItem, plannerItemData, validatePlannerItem, type PlannerItemInput } from './plannerItems.js'

export async function updatePlannerItem(ctx: AppContext, id: number, item: PlannerItemInput | null): Promise<void> {
  await validatePlannerItem({ item })
  const existing = await ownPlannerItem(ctx, id)
  await ctx.db.plannerItem.update({ where: { id: existing.id }, data: plannerItemData(item!) })
}
