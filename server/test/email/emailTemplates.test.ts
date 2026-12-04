import { describe, expect, it } from 'vitest'
import { EmailTemplates } from '../../src/application/common/email/emailTemplates.js'
import { EmailPolicy } from '../../src/domain/rules/emailPolicy.js'
import type { NotificationKind } from '../../src/domain/enums.js'

const BaseUrl = 'https://icu.nsbm.ac.lk/'

describe('e-mail templates', () => {
  it('one update uses its title as the subject', () => {
    const mail = EmailTemplates.updates('a@x.lk', 'Sahan', [{ title: 'Hall assigned: Software Architecture', body: 'LH-101, Mon 9:00', link: '/calendar' }], BaseUrl)
    expect(mail.subject).toBe('Hall assigned: Software Architecture')
    expect(mail.textBody).toContain('https://icu.nsbm.ac.lk/calendar')
  })
  it('several updates are batched into one email', () => {
    const mail = EmailTemplates.updates('a@x.lk', 'Sahan', [{ title: 'One', body: 'a', link: null }, { title: 'Two', body: 'b', link: null }, { title: 'Three', body: 'c', link: null }], BaseUrl)
    expect(mail.subject).toBe('3 new updates from the Industry Collaboration Unit')
    expect(mail.htmlBody).toContain('Three')
  })
  it('text from the platform is html encoded', () => {
    const mail = EmailTemplates.updates('a@x.lk', '<Sahan>', [{ title: '<script>alert(1)</script>', body: 'a & b', link: null }], BaseUrl)
    expect(mail.htmlBody).not.toContain('<script>')
    expect(mail.htmlBody).toContain('&lt;script&gt;')
    expect(mail.htmlBody).toContain('&lt;Sahan&gt;')
  })
  it.each(['https://evil.example/phish', '//evil.example', 'javascript:alert(1)'])('links never leave the platform (%s)', (link) => {
    const mail = EmailTemplates.updates('a@x.lk', 'Sahan', [{ title: 'T', body: 'B', link }], BaseUrl)
    const hrefs = [...mail.htmlBody.matchAll(/href="([^"]*)"/g)].map((m) => m[1])
    expect(hrefs.length).toBeGreaterThan(0)
    for (const href of hrefs) expect(href.startsWith('https://icu.nsbm.ac.lk/')).toBe(true)
  })
  it('reset email carries the link and says how long it works', () => {
    const url = 'https://icu.nsbm.ac.lk/reset-password?email=a%40x.lk&token=abc_123'
    const mail = EmailTemplates.passwordReset('a@x.lk', 'Amaya', url, 60)
    expect(mail.subject).toBe('Reset your password')
    expect(mail.textBody).toContain(url)
    expect(mail.textBody).toContain('60 minutes')
    expect(mail.textBody).toContain('ignore this e-mail')
    expect(mail.htmlBody).toContain('href="https://icu.nsbm.ac.lk/reset-password?email=a%40x.lk&amp;token=abc_123"')
  })
  it('digest says when there is nothing new', () => {
    expect(EmailTemplates.weeklyDigest('a@x.lk', 'Sahan', [], BaseUrl).textBody).toContain('all caught up')
  })
  it.each([
    ['HallAssigned', true, true], ['HallAssigned', false, false], ['AccountSecurity', false, true],
    ['CalendarEvent', true, false], ['IndustryEvent', true, false], ['Welcome', true, true],
  ] as [NotificationKind, boolean, boolean][])('policy decides what is emailed (%s, wants %s)', (kind, wants, emailed) => {
    expect(EmailPolicy.shouldEmail(kind, wants)).toBe(emailed)
  })
})
