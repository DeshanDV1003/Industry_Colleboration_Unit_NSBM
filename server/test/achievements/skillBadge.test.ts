import { describe, expect, it } from 'vitest'
import { SkillBadgeRules } from '../../src/domain/entities/skillBadge.js'
import { DomainRuleError } from '../../src/domain/domainRuleError.js'
import { addDays } from '../../src/shared/dates.js'

const Now = new Date(Date.UTC(2026, 10, 22, 9))

describe('skill badges', () => {
  it('approved badge gets a code and cannot be requested again', () => {
    let badge: Record<string, unknown> = { ...SkillBadgeRules.request('Correct baseline answer', '  ', Now) }
    expect(badge.status).toBe('Pending')
    expect(badge.studentNote).toBeNull()
    badge = { ...badge, ...SkillBadgeRules.approve(badge.status as string, 'Dr Lecturer', 'BDG-ABCD2345', null, Now) }
    expect(badge.status).toBe('Approved')
    expect(badge.verificationCode).toBe('BDG-ABCD2345')
    expect(() => SkillBadgeRules.requestAgain(badge.status as string, 'x', null, Now)).toThrow(DomainRuleError)
    expect(() => SkillBadgeRules.decline(badge.status as string, 'Dr Lecturer', 'no', Now)).toThrow(DomainRuleError)
  })

  it('declining needs advice and allows asking again', () => {
    let badge: Record<string, unknown> = { ...SkillBadgeRules.request('evidence', null, Now) }
    expect(() => SkillBadgeRules.decline('Pending', 'Dr Lecturer', ' ', Now)).toThrow(DomainRuleError)
    badge = { ...badge, ...SkillBadgeRules.decline('Pending', 'Dr Lecturer', 'Pass one more task first.', Now) }
    expect(badge.status).toBe('Rejected')
    expect(() => SkillBadgeRules.approve(badge.status as string, 'x', 'BDG-X', null, Now)).toThrow(DomainRuleError)
    badge = { ...badge, ...SkillBadgeRules.requestAgain(badge.status as string, 'more evidence', 'Done now', addDays(Now, 3)) }
    expect(badge.status).toBe('Pending')
    expect(badge.reviewNote).toBeNull()
    expect(badge.evidenceSummary).toBe('more evidence')
  })

  it('pending badge cannot be requested twice', () => {
    expect(() => SkillBadgeRules.requestAgain('Pending', 'evidence', null, Now)).toThrow(DomainRuleError)
  })
})
