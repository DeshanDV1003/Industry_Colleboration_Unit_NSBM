import type { AppContext } from '../../common/interfaces.js'
import { ownPlannerItem } from './plannerItems.js'

export async function setPlannerItemDone(ctx: AppContext, id: number, done: boolean): Promise<void> {
  const item = await ownPlannerItem(ctx, id)
  if (item.isDone === done) return
  await ctx.db.plannerItem.update({ where: { id }, data: { isDone: done, completedAt: done ? ctx.clock.utcNow() : null } })
}
