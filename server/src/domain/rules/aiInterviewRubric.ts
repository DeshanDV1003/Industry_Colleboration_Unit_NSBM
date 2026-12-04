import type { InterviewStage } from '../enums.js'

/**
 * The fixed criteria the AI practice interviewer scores against, so feedback is comparable between sessions.
 * Scores run from 1 (needs work) to 5 (strong) and describe the answers given, never the person.
 */
export const AiInterviewRubric = {
  MinScore: 1,
  MaxScore: 5,
  QuestionsPerSession: 6,
  MaxAnswerLength: 4000,
  criteriaFor(stage: InterviewStage): readonly string[] {
    return stage === 'Technical' ? Technical : SoftSkills
  },
} as const

const SoftSkills = [
  'Structure (situation, action, result)',
  'Specific examples',
  'Clarity and conciseness',
  'Relevance to the role',
  'Reflection and learning',
] as const

const Technical = [
  'Technical accuracy',
  'Problem-solving approach',
  'Clarity of explanation',
  'Use of concrete examples',
  'Awareness of trade-offs',
] as const
