import { currentStudent } from '../../common/currentProfile.js'
import { BusinessRuleError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

export interface UpdateMySkillsCommand { skillIds: number[] | null }

const validate = validator<UpdateMySkillsCommand>((r) => {
  r.rule('SkillIds', (x) => x.skillIds).notNull()
  r.rule('SkillIds', (x) => x.skillIds).must((ids) => ids == null || new Set(ids).size === ids.length).withMessage('Each skill can be listed once.')
})

/** Replaces the skills the student lists. Listing a skill is a claim — it never creates a practice signal. */
export async function updateMySkills(ctx: AppContext, command: UpdateMySkillsCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const ids = command.skillIds!
  const student = await currentStudent(db, ctx.user)
  if (await db.skill.count({ where: { id: { in: ids } } }) !== ids.length) throw new BusinessRuleError('One or more selected skills do not exist.')
  const existing = new Set((await db.studentSkill.findMany({ where: { studentId: student.id }, select: { skillId: true } })).map((s) => s.skillId))
  await db.studentSkill.deleteMany({ where: { studentId: student.id, skillId: { notIn: ids } } })
  const added = ids.filter((id) => !existing.has(id))
  if (added.length > 0)
    await db.studentSkill.createMany({ data: added.map((skillId) => ({ studentId: student.id, skillId, addedAt: ctx.clock.utcNow() })) })
}
