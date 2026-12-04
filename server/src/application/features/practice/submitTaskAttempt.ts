import { PatternCheckRules } from '../../../domain/rules/patternCheckRules.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { TaskAttemptDto } from './practiceDtos.js'
import { ensureApprovedTask, loadChecks, toAttemptDto } from './practiceQueries.js'

export interface SubmitTaskAttemptCommand { taskId: number; code: string | null }

const validate = validator<SubmitTaskAttemptCommand>((r) => {
  r.rule('TaskId', (x) => x.taskId).greaterThan(0)
  r.rule('Code', (x) => x.code).notEmpty().withMessage('Write your solution before submitting.').maximumLength(20000)
})

/** Runs the task's pattern checks against the submitted code and records the attempt. The code is never executed. */
export async function submitTaskAttempt(ctx: AppContext, command: SubmitTaskAttemptCommand): Promise<TaskAttemptDto> {
  await validate(command)
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  await ensureApprovedTask(db, command.taskId)
  const checks = await loadChecks(db, command.taskId)
  const previous = await db.taskAttempt.aggregate({ where: { taskId: command.taskId, studentId: student.id }, _max: { attemptNumber: true } })
  const code = command.code!
  const results = checks.map((c) => ({ checkId: c.id, passed: PatternCheckRules.passes(code, c.pattern, c.shouldMatch) }))
  const attempt = await db.taskAttempt.create({
    data: {
      studentId: student.id, taskId: command.taskId, attemptNumber: (previous._max.attemptNumber ?? 0) + 1, code, submittedAt: ctx.clock.utcNow(),
      totalChecks: checks.length, passedChecks: results.filter((r) => r.passed).length, checkResults: { create: results },
    },
    include: { checkResults: true, reviews: true },
  })
  return toAttemptDto(attempt, checks)
}
