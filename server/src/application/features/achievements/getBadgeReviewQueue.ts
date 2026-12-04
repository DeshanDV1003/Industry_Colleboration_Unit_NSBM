import type { ModerationStatus } from '../../../domain/enums.js'
import { currentLecturer } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { BadgeReviewItemDto } from './achievementDtos.js'

/** Every badge request for lecturers; the page filters by status so tab counts stay accurate. */
export async function getBadgeReviewQueue(ctx: AppContext): Promise<BadgeReviewItemDto[]> {
  await currentLecturer(ctx.db, ctx.user)
  const rows = await ctx.db.skillBadge.findMany({
    orderBy: [{ requestedAt: 'asc' }, { id: 'asc' }],
    include: { skill: { select: { name: true } }, student: { include: { careerPath: { select: { name: true } } } } },
  })
  return rows.map((r) => ({
    id: r.id, studentName: `${r.student.firstName} ${r.student.lastName}`, studentNo: r.student.studentNo, programme: r.student.programme,
    careerPathName: r.student.careerPath?.name ?? null, skillName: r.skill.name, evidence: r.evidenceSummary.split('\n').filter((l) => l.length > 0),
    studentNote: r.studentNote, requestedAt: r.requestedAt, status: r.status as ModerationStatus, reviewerName: r.reviewerName,
    reviewNote: r.reviewNote, reviewedAt: r.reviewedAt,
  }))
}
