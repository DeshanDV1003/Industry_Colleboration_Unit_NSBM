import type { ProgressLevel } from '../enums.js'

/** Maps roadmap completion to a progress level shown on the student's achievements and profile card. */
export const ProgressLevelRules = {
  levelFor(completedSteps: number, totalSteps: number): ProgressLevel {
    if (totalSteps <= 0) return 'Explorer'
    const percent = Math.trunc((completedSteps * 100) / totalSteps)
    if (percent >= 100) return 'RoadmapComplete'
    if (percent >= 75) return 'Advanced'
    if (percent >= 50) return 'Practitioner'
    if (percent >= 25) return 'Builder'
    return 'Explorer'
  },
}
