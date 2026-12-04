import { AnswerInputMode } from '../../../domain/enums.js'
import { InterviewFeedbackRules } from '../../../domain/rules/interviewFeedbackRules.js'
import { currentStudent } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { AnswerFeedbackDto } from './interviewDtos.js'
import { buildFeedback, joinKeywords, keywordList } from './interviewFeedback.js'

export interface SubmitInterviewAnswerCommand { questionId: number; text: string | null; inputMode: AnswerInputMode | null }

const validate = validator<SubmitInterviewAnswerCommand>((r) => {
  r.rule('QuestionId', (x) => x.questionId).greaterThan(0)
  r.rule('Text', (x) => x.text).notEmpty().withMessage('Write or say your answer first.').maximumLength(4000)
  r.rule('InputMode', (x) => x.inputMode).isInEnum(AnswerInputMode)
})

/** Saves a practice answer and returns simple topic feedback. Students can answer again as often as they like. */
export async function submitInterviewAnswer(ctx: AppContext, command: SubmitInterviewAnswerCommand): Promise<AnswerFeedbackDto> {
  await validate(command)
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const question = await db.interviewQuestion.findUnique({ where: { id: command.questionId } })
  if (!question) throw NotFoundError.for('Interview question', command.questionId)
  const text = command.text!.trim()
  const answer = await db.interviewAnswer.create({
    data: {
      studentId: student.id, questionId: question.id, text, inputMode: command.inputMode ?? 'Typed', answeredAt: ctx.clock.utcNow(),
      wordCount: InterviewFeedbackRules.countWords(text),
      matchedKeywords: joinKeywords(InterviewFeedbackRules.matchedKeywords(text, keywordList(question.keywords))),
    },
  })
  return buildFeedback(answer, question)
}
