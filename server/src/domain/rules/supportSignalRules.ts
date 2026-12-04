import type { SupportSignal } from '../enums.js'

const InactivityWindowMs = 14 * 86_400_000

/** Simple, transparent rules for early-support flags. They help lecturers decide whom to contact, nothing more. */
export const SupportSignalRules = {
  InactivityWindowDays: 14,
  LowBaselinePercent: 40,
  StrugglingAttempts: 2,
  /**
   * @param hasPractised Any baseline, task attempt, knowledge check or interview answer.
   * @param lastActivityAt The latest activity of any kind, including applications.
   * @param tasksStruggling Tasks with at least two attempts and fewer than half the checks passed.
   */
  evaluate(hasCareerPath: boolean, hasPractised: boolean, lastActivityAt: Date | null, now: Date,
    baselinePercent: number | null, tasksStruggling: number): SupportSignal[] {
    const signals: SupportSignal[] = []
    if (!hasCareerPath) signals.push('NoCareerPath')
    if (!hasPractised) signals.push('NoPracticeYet')
    if (lastActivityAt && now.getTime() - lastActivityAt.getTime() > InactivityWindowMs) signals.push('Inactive')
    if (baselinePercent !== null && baselinePercent < 40) signals.push('LowBaseline')
    if (tasksStruggling > 0) signals.push('StrugglingWithTask')
    return signals
  },
  isStruggling(attempts: number, bestPassed: number, totalChecks: number): boolean {
    return attempts >= 2 && totalChecks > 0 && bestPassed * 2 < totalChecks
  },
}
