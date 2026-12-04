import { currentStudent, requireCareerPathId } from '../../common/currentProfile.js'
import { BusinessRuleError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { BaselineResultDto } from './baselineDtos.js'
import { buildBaselineResult, loadQuestions } from './baselineResults.js'

export interface BaselineAnswerInput { questionId: number; optionId: number }

const validate = validator<{ answers: BaselineAnswerInput[] }>((r) => {
  r.rule('Answers', (x) => x.answers).notEmpty()
  r.rule('Answers', (x) => x.answers).must((a) => new Set(a.map((x) => x.questionId)).size === a.length).withMessage('Each question can be answered only once.')
})

/** Scores a full baseline attempt for the student's chosen path and stores it as practice evidence. */
export async function submitBaseline(ctx: AppContext, answersIn: BaselineAnswerInput[]): Promise<BaselineResultDto> {
  await validate({ answers: answersIn })
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = requireCareerPathId(student)
  const questions = await loadQuestions(db, pathId)
  const answers = new Map(answersIn.map((a) => [a.questionId, a.optionId]))
  if (questions.some((q) => !answers.has(q.id)) || answers.size !== questions.length)
    throw new BusinessRuleError('Answer every question in the baseline before submitting.')
  const rows = questions.map((q) => {
    const option = q.options.find((o) => o.id === answers.get(q.id))
    if (!option) throw new BusinessRuleError(`The selected option does not belong to question ${q.id}.`)
    return { questionId: q.id, selectedOptionId: option.id, isCorrect: option.isCorrect }
  })
  const attempt = await db.baselineAttempt.create({
    data: {
      studentId: student.id, careerPathId: pathId, completedAt: ctx.clock.utcNow(), questionCount: questions.length,
      correctCount: rows.filter((r) => r.isCorrect).length, answers: { create: rows },
    },
    include: { answers: true },
  })
  return buildBaselineResult(attempt, questions)
}
