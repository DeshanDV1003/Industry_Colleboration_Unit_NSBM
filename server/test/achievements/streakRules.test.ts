import { describe, expect, it } from 'vitest'
import { StreakRules } from '../../src/domain/rules/streakRules.js'
import { ProgressLevelRules } from '../../src/domain/rules/progressLevelRules.js'
import { addDays, dateOnly, weekStart } from '../../src/shared/dates.js'

// Sunday 22 Nov 2026; its week starts on Monday 16 Nov.
const Today = dateOnly(2026, 11, 22)
const weeksAgo = (weeks: number, day = 2) => addDays(dateOnly(2026, 11, 16), -7 * weeks + day)

describe('streaks', () => {
  it('weeks start on monday', () => {
    expect(weekStart(Today)).toEqual(dateOnly(2026, 11, 16))
    expect(weekStart(dateOnly(2026, 11, 16))).toEqual(dateOnly(2026, 11, 16))
  })
  it('streak counts consecutive active weeks ending this week', () => {
    expect(StreakRules.currentStreak([weeksAgo(0), weeksAgo(1), weeksAgo(1, 4), weeksAgo(2), weeksAgo(4)], Today)).toBe(3)
  })
  it('streak stays alive until the week ends', () => {
    expect(StreakRules.currentStreak([weeksAgo(1), weeksAgo(2)], Today)).toBe(2)
    expect(StreakRules.currentStreak([weeksAgo(2)], Today)).toBe(0)
    expect(StreakRules.currentStreak([], Today)).toBe(0)
  })
  it('best streak finds the longest run', () => {
    expect(StreakRules.bestStreak([weeksAgo(10), weeksAgo(9), weeksAgo(8), weeksAgo(8, 5), weeksAgo(5), weeksAgo(0)])).toBe(3)
    expect(StreakRules.bestStreak([])).toBe(0)
  })
  it('recent weeks are oldest first ending this week', () => {
    expect(StreakRules.recentWeeks([weeksAgo(0), weeksAgo(2)], Today, 4)).toEqual([false, true, false, true])
  })
  it.each([
    [0, 0, 'Explorer'], [1, 6, 'Explorer'], [2, 6, 'Builder'], [3, 6, 'Practitioner'], [5, 6, 'Advanced'], [6, 6, 'RoadmapComplete'],
  ])('level follows roadmap completion (%i of %i)', (completed, total, expected) => {
    expect(ProgressLevelRules.levelFor(completed, total)).toBe(expected)
  })
})
