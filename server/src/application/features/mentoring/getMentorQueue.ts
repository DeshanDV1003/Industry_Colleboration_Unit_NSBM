import { currentPartner } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { mentorQuestionInclude, toMentorQuestionDto, type MentorQuestionDto } from './mentorQuestionDto.js'

/** All student questions for industry mentors: unanswered (oldest first), then answered. */
export async function getMentorQueue(ctx: AppContext): Promise<MentorQuestionDto[]> {
  await currentPartner(ctx.db, ctx.user)
  const rows = await ctx.db.mentorQuestion.findMany({ orderBy: { askedAt: 'asc' }, include: mentorQuestionInclude })
  return rows.sort((a, b) => Number(a.reply !== null) - Number(b.reply !== null)).map(toMentorQuestionDto)
}
