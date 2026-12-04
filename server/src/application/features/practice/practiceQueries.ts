import { NotFoundError } from '../../common/errors.js'
import type { Db } from '../../common/interfaces.js'
import type { TaskAttemptDto } from './practiceDtos.js'

/** Students only ever see approved tasks. */
export async function ensureApprovedTask(db: Db, taskId: number): Promise<void> {
  if (!await db.industryTask.findFirst({ where: { id: taskId, status: 'Approved' } })) throw NotFoundError.for('Task', taskId)
}

export const loadChecks = (db: Db, taskId: number) => db.taskCheck.findMany({ where: { taskId }, orderBy: { sortOrder: 'asc' } })

interface AttemptRow {
  id: number; attemptNumber: number; submittedAt: Date; passedChecks: number; totalChecks: number; code: string
  checkResults: { checkId: number; passed: boolean }[]
  reviews: { reviewerName: string; comment: string; improvements: string | null; reviewedAt: Date }[]
}

export function toAttemptDto(attempt: AttemptRow, checks: readonly { id: number; description: string; hint: string | null }[]): TaskAttemptDto {
  const passed = new Map(attempt.checkResults.map((r) => [r.checkId, r.passed]))
  return {
    id: attempt.id, attemptNumber: attempt.attemptNumber, submittedAt: attempt.submittedAt, passedChecks: attempt.passedChecks,
    totalChecks: attempt.totalChecks, code: attempt.code,
    results: checks.filter((c) => passed.has(c.id)).map((c) => ({ checkId: c.id, description: c.description, passed: passed.get(c.id)!, hint: passed.get(c.id) ? null : c.hint })),
    reviews: [...attempt.reviews].sort((a, b) => a.reviewedAt.getTime() - b.reviewedAt.getTime())
      .map((r) => ({ reviewerName: r.reviewerName, comment: r.comment, improvements: r.improvements, reviewedAt: r.reviewedAt })),
  }
}
