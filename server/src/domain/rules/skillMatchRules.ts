import type { SkillEvidence } from '../enums.js'
import { SkillSignalRules } from './skillSignalRules.js'

/**
 * Transparent rules for comparing a student's profile with the skills a role or vacancy asks for.
 * The match percentage counts overlapping required skills only. It does not measure CV quality,
 * promise an interview or predict hiring.
 */
export const SkillMatchRules = {
  classify(listed: boolean, practised: boolean): SkillEvidence {
    return practised ? 'PracticeSignal' : listed ? 'ListedOnly' : 'Missing'
  },
  /** Share of required skills that appear in the profile (listed or practised). */
  matchPercent(requiredEvidence: readonly SkillEvidence[]): number {
    return SkillSignalRules.percent(requiredEvidence.filter((e) => e !== 'Missing').length, requiredEvidence.length)
  },
}
