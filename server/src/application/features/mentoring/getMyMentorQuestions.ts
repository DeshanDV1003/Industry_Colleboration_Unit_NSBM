import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { mentorQuestionInclude, toMentorQuestionDto, type MentorQuestionDto } from './mentorQuestionDto.js'

export async function getMyMentorQuestions(ctx: AppContext): Promise<MentorQuestionDto[]> {
  const student = await currentStudent(ctx.db, ctx.user)
  const rows = await ctx.db.mentorQuestion.findMany({ where: { studentId: student.id }, orderBy: { askedAt: 'desc' }, include: mentorQuestionInclude })
  return rows.map(toMentorQuestionDto)
}
