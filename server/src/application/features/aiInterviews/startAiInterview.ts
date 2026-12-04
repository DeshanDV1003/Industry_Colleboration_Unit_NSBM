import { InterviewStage, SkillImportance } from '../../../domain/enums.js'
import { compareText } from '../../../shared/text.js'
import { currentStudent } from '../../common/currentProfile.js'
import { AiServiceUnavailableError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { advance } from './aiInterviewConductor.js'
import type { AiInterviewDto } from './aiInterviewDtos.js'
import { saveSession, toDto, type SessionState } from './aiInterviewSession.js'

export interface StartAiInterviewCommand { stage: InterviewStage | null; consentToAiProcessing: boolean }

const GeneralRole = 'a graduate role in the software industry'
const FocusSkillCount = 6

const validate = validator<StartAiInterviewCommand>((r) => {
  r.rule('Stage', (x) => x.stage).isInEnum(InterviewStage)
  r.rule('ConsentToAiProcessing', (x) => x.consentToAiProcessing).equal(true)
    .withMessage('Agree to send your answers to the AI service to use the AI interviewer.')
})

/**
 * Starts a practice interview and gets the AI's opening question. The student must agree that their typed
 * answers are sent to the AI service (no audio or video is ever sent).
 */
export async function startAiInterview(ctx: AppContext, command: StartAiInterviewCommand): Promise<AiInterviewDto> {
  await validate(command)
  if (!ctx.ai.isAvailable) throw new AiServiceUnavailableError('The AI interviewer is not set up yet. Use the standard practice questions for now.')
  const student = await currentStudent(ctx.db, ctx.user)
  const path = student.careerPathId === null ? null : await ctx.db.careerPath.findUnique({
    where: { id: student.careerPathId }, select: { name: true, skills: { select: { importance: true, skill: { select: { name: true } } } } },
  })
  const focus = path
    ? [...path.skills].sort((a, b) => SkillImportance.numberOf(a.importance as SkillImportance) - SkillImportance.numberOf(b.importance as SkillImportance)
      || compareText(a.skill.name, b.skill.name)).slice(0, FocusSkillCount).map((s) => s.skill.name)
    : []
  const now = ctx.clock.utcNow()
  const session: SessionState = {
    id: null, studentId: student.id, stage: command.stage!, targetRole: path?.name ?? GeneralRole, focusSkills: focus.join(', '),
    status: 'InProgress', consentedAt: now, startedAt: now, completedAt: null, feedbackSummary: null, strengths: null, improvements: null,
    turns: [], scores: [],
  }
  // The session is saved only once the opening question exists, so a service error leaves nothing half-made.
  await advance(ctx, session)
  await saveSession(ctx.db, session)
  return toDto(session)
}
