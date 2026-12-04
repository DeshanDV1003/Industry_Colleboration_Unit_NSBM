import { SkillCategory } from '../../../domain/enums.js'
import { compareText } from '../../../shared/text.js'
import type { AppContext } from '../../common/interfaces.js'
import type { SkillDto } from './careerDtos.js'

/** The full skills catalogue, used when tagging tasks and vacancies. */
export async function getSkills(ctx: AppContext): Promise<SkillDto[]> {
  const skills = await ctx.db.skill.findMany()
  return skills
    .sort((a, b) => SkillCategory.numberOf(a.category as SkillCategory) - SkillCategory.numberOf(b.category as SkillCategory) || compareText(a.name, b.name))
    .map((s) => ({ id: s.id, name: s.name, category: s.category }))
}
