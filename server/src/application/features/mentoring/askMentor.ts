import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

export interface AskMentorCommand { title: string | null; body: string | null }

const validate = validator<AskMentorCommand>((r) => {
  r.rule('Title', (x) => x.title).notEmpty().maximumLength(200)
  r.rule('Body', (x) => x.body).notEmpty().minimumLength(20).withMessage('Describe your question in at least 20 characters.').maximumLength(4000)
})

/** Adds a question to the mentor queue, where an industry partner can reply. */
export async function askMentor(ctx: AppContext, command: AskMentorCommand): Promise<{ id: number }> {
  await validate(command)
  const student = await currentStudent(ctx.db, ctx.user)
  const question = await ctx.db.mentorQuestion.create({
    data: { studentId: student.id, careerPathId: student.careerPathId, title: command.title!.trim(), body: command.body!.trim(), askedAt: ctx.clock.utcNow() },
  })
  return { id: question.id }
}
