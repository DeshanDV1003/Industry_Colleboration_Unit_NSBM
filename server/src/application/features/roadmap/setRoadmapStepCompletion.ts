import { currentStudent, requireCareerPathId } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

export interface SetRoadmapStepCompletionCommand { stepId: number; completed: boolean }

const validate = validator<SetRoadmapStepCompletionCommand>((r) => r.rule('StepId', (x) => x.stepId).greaterThan(0))

/** Marks a step of the student's roadmap as done or not done. Idempotent. */
export async function setRoadmapStepCompletion(ctx: AppContext, command: SetRoadmapStepCompletionCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = requireCareerPathId(student)
  if (!await db.roadmapStep.findFirst({ where: { id: command.stepId, careerPathId: pathId } })) throw NotFoundError.for('Roadmap step', command.stepId)
  const existing = await db.roadmapStepCompletion.findFirst({ where: { studentId: student.id, roadmapStepId: command.stepId } })
  if (command.completed && !existing)
    await db.roadmapStepCompletion.create({ data: { studentId: student.id, roadmapStepId: command.stepId, completedAt: ctx.clock.utcNow() } })
  else if (!command.completed && existing)
    await db.roadmapStepCompletion.delete({ where: { id: existing.id } })
}
