import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { toPlannerItemDto, type PlannerItemDto } from './plannerItems.js'

/** Open items first (soonest due date first, undated last), then completed items. */
export async function getMyPlanner(ctx: AppContext): Promise<PlannerItemDto[]> {
  const student = await currentStudent(ctx.db, ctx.user)
  const items = await ctx.db.plannerItem.findMany({ where: { studentId: student.id } })
  const due = (d: Date | null) => (d ? d.getTime() : Number.MAX_SAFE_INTEGER)
  return items
    .sort((a, b) => Number(a.isDone) - Number(b.isDone) || due(a.dueDate) - due(b.dueDate) || a.createdAt.getTime() - b.createdAt.getTime())
    .map(toPlannerItemDto)
}
