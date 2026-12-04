import type { AppContext } from '../../common/interfaces.js'
import { ownPlannerItem } from './plannerItems.js'

export async function deletePlannerItem(ctx: AppContext, id: number): Promise<void> {
  await ownPlannerItem(ctx, id)
  await ctx.db.plannerItem.delete({ where: { id } })
}
