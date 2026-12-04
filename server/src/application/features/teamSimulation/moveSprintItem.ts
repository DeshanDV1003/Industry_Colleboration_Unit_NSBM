import { SprintItemStatus } from '../../../domain/enums.js'
import { currentStudent, requireCareerPathId } from '../../common/currentProfile.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

export interface MoveSprintItemCommand { workItemId: number; status: SprintItemStatus | null }

const validate = validator<MoveSprintItemCommand>((r) => {
  r.rule('WorkItemId', (x) => x.workItemId).greaterThan(0)
  r.rule('Status', (x) => x.status).isInEnum(SprintItemStatus)
})

/** Picks up (first move) or moves a card in the student's own role to a new column. */
export async function moveSprintItem(ctx: AppContext, command: MoveSprintItemCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = requireCareerPathId(student)
  const item = await db.sprintWorkItem.findUnique({ where: { id: command.workItemId } })
  if (!item) throw NotFoundError.for('Work item', command.workItemId)
  if (item.careerPathId !== pathId) throw new BusinessRuleError('This card belongs to another role. Pick up cards for your own career path.')
  const data = { status: command.status!, updatedAt: ctx.clock.utcNow() }
  const existing = await db.sprintItemProgress.findFirst({ where: { studentId: student.id, workItemId: item.id } })
  if (existing) await db.sprintItemProgress.update({ where: { id: existing.id }, data })
  else await db.sprintItemProgress.create({ data: { studentId: student.id, workItemId: item.id, ...data } })
}
