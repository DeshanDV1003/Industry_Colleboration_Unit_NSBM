import { currentPartner } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'

export interface AttemptReviewDto { reviewerName: string; comment: string; improvements: string | null; reviewedAt: Date }

/** A student's latest attempt on one of the company's tasks, ready for a review comment. */
export interface AttemptForReviewDto {
  attemptId: number; taskId: number; taskTitle: string; studentName: string; studentNo: string; attemptNumber: number
  submittedAt: Date; passedChecks: number; totalChecks: number; code: string; reviews: AttemptReviewDto[]
}

/** Each student's latest attempt on the partner company's tasks, unreviewed first. */
export async function getAttemptsForReview(ctx: AppContext): Promise<AttemptForReviewDto[]> {
  const partner = await currentPartner(ctx.db, ctx.user)
  const attempts = await ctx.db.taskAttempt.findMany({
    where: { task: { companyId: partner.companyId } },
    include: { task: { select: { title: true } }, student: { select: { firstName: true, lastName: true, studentNo: true } }, reviews: { orderBy: { reviewedAt: 'asc' } } },
  })
  const latest = new Map<string, number>()
  for (const a of attempts) {
    const key = `${a.taskId}:${a.studentId}`
    latest.set(key, Math.max(latest.get(key) ?? 0, a.attemptNumber))
  }
  return attempts
    .filter((a) => a.attemptNumber === latest.get(`${a.taskId}:${a.studentId}`))
    .map((a) => ({
      attemptId: a.id, taskId: a.taskId, taskTitle: a.task.title, studentName: `${a.student.firstName} ${a.student.lastName}`,
      studentNo: a.student.studentNo, attemptNumber: a.attemptNumber, submittedAt: a.submittedAt, passedChecks: a.passedChecks,
      totalChecks: a.totalChecks, code: a.code,
      reviews: a.reviews.map((r) => ({ reviewerName: r.reviewerName, comment: r.comment, improvements: r.improvements, reviewedAt: r.reviewedAt })),
    }))
    .sort((a, b) => Number(a.reviews.length > 0) - Number(b.reviews.length > 0) || b.submittedAt.getTime() - a.submittedAt.getTime())
}
