import { SkillImportance } from '../../../domain/enums.js'
import { compareText } from '../../../shared/text.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { splitEntryRoles, type CareerPathDetailDto } from './careerDtos.js'

export async function getCareerPath(ctx: AppContext, slug: string): Promise<CareerPathDetailDto> {
  const path = await ctx.db.careerPath.findFirst({ where: { slug }, include: { skills: { include: { skill: true } } } })
  if (!path) throw NotFoundError.for('Career path', slug)
  const isSelected = ctx.user.userId ? (await ctx.db.student.count({ where: { userId: ctx.user.userId, careerPathId: path.id } })) > 0 : false
  const skills = path.skills
    .sort((a, b) => SkillImportance.numberOf(a.importance as SkillImportance) - SkillImportance.numberOf(b.importance as SkillImportance) || compareText(a.skill.name, b.skill.name))
    .map((s) => ({ skillId: s.skillId, name: s.skill.name, category: s.skill.category, importance: s.importance, description: s.skill.description }))
  return { id: path.id, slug: path.slug, name: path.name, tagline: path.tagline, description: path.description, entryRoles: splitEntryRoles(path.entryRoles), skills, isSelected }
}
