import { CvKeywordRules } from '../../../domain/rules/cvKeywordRules.js'
import { sortByText } from '../../../shared/text.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { CvKeywordMatchDto } from './cvDtos.js'

const validate = validator<{ text: string | null }>((r) =>
  r.rule('Text', (x) => x.text).notEmpty().withMessage('Paste some text from your CV first.').maximumLength(20000))

/** Highlights catalogue skills mentioned in pasted CV text. No skill level and no ATS score. */
export async function findCvKeywords(ctx: AppContext, text: string | null): Promise<CvKeywordMatchDto[]> {
  await validate({ text })
  const student = await currentStudent(ctx.db, ctx.user)
  const listed = new Set((await ctx.db.studentSkill.findMany({ where: { studentId: student.id }, select: { skillId: true } })).map((s) => s.skillId))
  const skills = sortByText(await ctx.db.skill.findMany(), (s) => s.name)
  return skills.filter((s) => CvKeywordRules.mentions(text!, s.name)).map((s) => ({ skillId: s.id, name: s.name, alreadyListed: listed.has(s.id) }))
}
