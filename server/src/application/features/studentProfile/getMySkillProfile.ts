import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'

/** The skills a student lists (self-reported) and whether partners may view their profile. */
export interface MySkillProfileDto { skillIds: number[]; shareProfileWithPartners: boolean }

export async function getMySkillProfile(ctx: AppContext): Promise<MySkillProfileDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  const skills = await ctx.db.studentSkill.findMany({ where: { studentId: student.id }, select: { skillId: true } })
  return { skillIds: skills.map((s) => s.skillId), shareProfileWithPartners: student.shareProfileWithPartners }
}
