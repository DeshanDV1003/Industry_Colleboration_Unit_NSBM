import { PlannerItemKind } from '../../../domain/enums.js'
import { formatDateOnlyOrNull } from '../../../shared/dates.js'
import { currentStudent } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

export interface PlannerItemDto { id: number; kind: string; title: string; notes: string | null; dueDate: string | null; isDone: boolean; completedAt: Date | null }
export interface PlannerItemInput { kind: PlannerItemKind | null; title: string | null; notes: string | null; dueDate: Date | null }

/** Validates a planner item sent as "Item". */
export const validatePlannerItem = validator<{ item: PlannerItemInput | null }>((r) => {
  r.rule('Item', (x) => x.item).notNull()
  r.child('Item', (x) => x.item, (c) => {
    c.rule('Kind', (x) => x.kind).isInEnum(PlannerItemKind)
    c.rule('Title', (x) => x.title).notEmpty().maximumLength(200)
    c.rule('Notes', (x) => x.notes).maximumLength(1000)
    c.rule('DueDate', (x) => x.dueDate).notNull().when((x) => x.kind === 'Deadline').withMessage('A deadline needs a due date.')
  })
})

export const plannerItemData = (item: PlannerItemInput) => ({
  kind: item.kind!, title: item.title!.trim(), notes: item.notes?.trim() ? item.notes.trim() : null, dueDate: item.dueDate,
})

export const toPlannerItemDto = (p: { id: number; kind: string; title: string; notes: string | null; dueDate: Date | null; isDone: boolean; completedAt: Date | null }): PlannerItemDto =>
  ({ id: p.id, kind: p.kind, title: p.title, notes: p.notes, dueDate: formatDateOnlyOrNull(p.dueDate), isDone: p.isDone, completedAt: p.completedAt })

/** Loads one of the signed-in student's own planner items (404 for anyone else's). */
export async function ownPlannerItem(ctx: AppContext, id: number) {
  const student = await currentStudent(ctx.db, ctx.user)
  const item = await ctx.db.plannerItem.findFirst({ where: { id, studentId: student.id } })
  if (!item) throw NotFoundError.for('Planner item', id)
  return item
}
