import type { SkillSignal } from '../enums.js'

const StrongThreshold = 0.75
const DevelopingThreshold = 0.4

/** .NET Math.Round: halves go to the even neighbour. */
export function roundHalfEven(value: number): number {
  const floor = Math.floor(value)
  const diff = value - floor
  if (Math.abs(diff - 0.5) < 1e-9) return floor % 2 === 0 ? floor : floor + 1
  return Math.round(value)
}

/** Simple, transparent rules that turn answer counts into a practice signal (not a trained model). */
export const SkillSignalRules = {
  classify(correct: number, total: number): SkillSignal {
    if (total <= 0) return 'NeedsPractice'
    const ratio = correct / total
    return ratio >= StrongThreshold ? 'Strong' : ratio >= DevelopingThreshold ? 'Developing' : 'NeedsPractice'
  },
  percent(part: number, whole: number): number {
    return whole <= 0 ? 0 : roundHalfEven((100 * part) / whole)
  },
}
