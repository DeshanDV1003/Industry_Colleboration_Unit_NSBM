export interface CareerPathSummaryDto {
  id: number; slug: string; name: string; tagline: string; entryRoles: string[]; coreSkills: string[]
  skillCount: number; roadmapStepCount: number; isSelected: boolean
}
export interface CareerSkillDto { skillId: number; name: string; category: string; importance: string; description: string | null }
export interface CareerPathDetailDto {
  id: number; slug: string; name: string; tagline: string; description: string; entryRoles: string[]; skills: CareerSkillDto[]; isSelected: boolean
}
export interface SkillDto { id: number; name: string; category: string }

/** Entry roles are stored as one ";"-separated text. */
export const splitEntryRoles = (entryRoles: string) => entryRoles.split(';').map((r) => r.trim()).filter((r) => r.length > 0)
