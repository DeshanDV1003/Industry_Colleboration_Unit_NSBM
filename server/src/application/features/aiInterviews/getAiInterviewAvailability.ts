import { AiInterviewRubric } from '../../../domain/rules/aiInterviewRubric.js'
import type { AppContext } from '../../common/interfaces.js'
import type { AiInterviewAvailabilityDto } from './aiInterviewDtos.js'

/** Whether the AI interviewer is configured, so the page can explain instead of failing. */
export const getAiInterviewAvailability = (ctx: AppContext): AiInterviewAvailabilityDto =>
  ({ isAvailable: ctx.ai.isAvailable, questionsPerSession: AiInterviewRubric.QuestionsPerSession })
