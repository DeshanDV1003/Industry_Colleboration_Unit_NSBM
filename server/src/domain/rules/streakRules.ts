import { addDays, weekStart } from '../../shared/dates.js'

/**
 * Weekly practice streaks. A week (Monday to Sunday) counts when the student practised at least once. Weekly, not
 * daily, so streaks reward steady habits without pressuring students to log in every day.
 */
export const StreakRules = {
  weekStart,
  /**
   * Consecutive active weeks ending this week. If nothing has happened yet this week, the streak counts up to
   * last week, because the student still has until Sunday to keep it going.
   */
  currentStreak(activityDays: readonly Date[], today: Date): number {
    const weeks = new Set(activityDays.map((d) => weekStart(d).getTime()))
    let week = weekStart(today)
    if (!weeks.has(week.getTime())) week = addDays(week, -7)
    let streak = 0
    while (weeks.has(week.getTime())) {
      streak++
      week = addDays(week, -7)
    }
    return streak
  },
  bestStreak(activityDays: readonly Date[]): number {
    const weeks = [...new Set(activityDays.map((d) => weekStart(d).getTime()))].sort((a, b) => a - b)
    let best = 0
    let run = 0
    for (let i = 0; i < weeks.length; i++) {
      run = i > 0 && weeks[i] - weeks[i - 1] === 7 * 86_400_000 ? run + 1 : 1
      best = Math.max(best, run)
    }
    return best
  },
  /** Whether each of the last `count` weeks was active, oldest first, ending this week. */
  recentWeeks(activityDays: readonly Date[], today: Date, count: number): boolean[] {
    const weeks = new Set(activityDays.map((d) => weekStart(d).getTime()))
    const thisWeek = weekStart(today)
    return Array.from({ length: count }, (_, i) => weeks.has(addDays(thisWeek, -7 * (count - 1 - i)).getTime()))
  },
}
