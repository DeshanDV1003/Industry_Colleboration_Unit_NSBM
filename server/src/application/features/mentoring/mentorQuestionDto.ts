import type { Prisma } from '@prisma/client'

export interface MentorQuestionDto {
  id: number; title: string; body: string; careerPathName: string | null; studentName: string; askedAt: Date
  reply: string | null; repliedBy: string | null; repliedByCompany: string | null; repliedAt: Date | null
}

export const mentorQuestionInclude = {
  careerPath: { select: { name: true } }, student: { select: { firstName: true, lastName: true } },
} satisfies Prisma.MentorQuestionInclude

type Row = Prisma.MentorQuestionGetPayload<{ include: typeof mentorQuestionInclude }>

export const toMentorQuestionDto = (q: Row): MentorQuestionDto => ({
  id: q.id, title: q.title, body: q.body, careerPathName: q.careerPath?.name ?? null, studentName: `${q.student.firstName} ${q.student.lastName}`,
  askedAt: q.askedAt, reply: q.reply, repliedBy: q.repliedBy, repliedByCompany: q.repliedByCompany, repliedAt: q.repliedAt,
})
