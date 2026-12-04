import { currentLecturer, fullName } from '../../common/currentProfile.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { notify, studentUserId } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

export interface AssignTaskCommand { studentId: number; taskId: number; note: string | null }

const validate = validator<AssignTaskCommand>((r) => {
  r.rule('StudentId', (x) => x.studentId).greaterThan(0)
  r.rule('TaskId', (x) => x.taskId).greaterThan(0)
  r.rule('Note', (x) => x.note).maximumLength(500)
})

/** Adds an approved industry task to a student's workflow as a lecturer suggestion. */
export async function assignTask(ctx: AppContext, command: AssignTaskCommand): Promise<{ id: number }> {
  await validate(command)
  const lecturer = await currentLecturer(ctx.db, ctx.user)
  if (!(await ctx.db.student.findUnique({ where: { id: command.studentId }, select: { id: true } }))) throw NotFoundError.for('Student', command.studentId)
  const task = await ctx.db.industryTask.findFirst({ where: { id: command.taskId, status: 'Approved' }, select: { title: true } })
  if (!task) throw new BusinessRuleError('Only approved industry tasks can be assigned.')
  if (await ctx.db.taskAssignment.findFirst({ where: { studentId: command.studentId, taskId: command.taskId }, select: { id: true } }))
    throw new BusinessRuleError('This task is already assigned to the student.')
  const name = fullName(lecturer)
  const now = ctx.clock.utcNow()
  const assignment = await ctx.db.taskAssignment.create({
    data: { studentId: command.studentId, taskId: command.taskId, lecturerId: lecturer.id, lecturerName: name,
      note: command.note?.trim() ? command.note.trim() : null, assignedAt: now },
  })
  await notify(ctx.db, await studentUserId(ctx.db, command.studentId), 'TaskAssigned', `Task assigned: ${task.title}`,
    `${name} suggested this task for you.`, NotificationLinks.task(command.taskId), now)
  return { id: assignment.id }
}
