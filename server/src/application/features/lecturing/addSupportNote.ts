import { currentLecturer, fullName } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { notify, studentUserId } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

export interface AddSupportNoteCommand { studentId: number; text: string | null }

const validate = validator<AddSupportNoteCommand>((r) => {
  r.rule('StudentId', (x) => x.studentId).greaterThan(0)
  r.rule('Text', (x) => x.text).notEmpty().minimumLength(10).withMessage('Write a note of at least 10 characters.').maximumLength(2000)
})

/** Saves an academic feedback note. The student sees it in their portfolio. */
export async function addSupportNote(ctx: AppContext, command: AddSupportNoteCommand): Promise<{ id: number }> {
  await validate(command)
  const lecturer = await currentLecturer(ctx.db, ctx.user)
  if (!(await ctx.db.student.findUnique({ where: { id: command.studentId }, select: { id: true } }))) throw NotFoundError.for('Student', command.studentId)
  const name = fullName(lecturer)
  const now = ctx.clock.utcNow()
  const note = await ctx.db.supportNote.create({
    data: { studentId: command.studentId, lecturerId: lecturer.id, lecturerName: name, text: command.text!.trim(), createdAt: now },
  })
  await notify(ctx.db, await studentUserId(ctx.db, command.studentId), 'LecturerNote', 'New feedback from your lecturer',
    `${name} left you a note.`, NotificationLinks.Portfolio, now)
  return { id: note.id }
}
