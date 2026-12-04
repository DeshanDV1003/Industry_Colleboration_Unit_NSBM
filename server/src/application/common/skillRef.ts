import { sortByText } from '../../shared/text.js'

export interface SkillRefDto { id: number; name: string }

/** Skills tagged on partner content, filtered by required/preferred and sorted by name. */
export const skillRefs = (skills: readonly { skillId: number; isRequired: boolean; skill: { name: string } }[], required: boolean): SkillRefDto[] =>
  sortByText(skills.filter((s) => s.isRequired === required), (s) => s.skill.name).map((s) => ({ id: s.skillId, name: s.skill.name }))
