import { currentStudent } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

const validate = validator<{ careerPathId: number }>((r) => r.rule('CareerPathId', (x) => x.careerPathId).greaterThan(0))

/** Sets the career role the signed-in student is preparing for. Re-selecting the current path is a no-op. */
export async function selectCareerPath(ctx: AppContext, careerPathId: number): Promise<void> {
  await validate({ careerPathId })
  if (!await ctx.db.careerPath.findUnique({ where: { id: careerPathId } })) throw NotFoundError.for('Career path', careerPathId)
  const student = await currentStudent(ctx.db, ctx.user)
  if (student.careerPathId === careerPathId) return
  await ctx.db.student.update({ where: { id: student.id }, data: { careerPathId, careerPathSelectedAt: ctx.clock.utcNow() } })
}
