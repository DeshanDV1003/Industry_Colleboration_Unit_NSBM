import type { EmailSender } from '../../application/common/interfaces.js'
import { EmailTemplates, type EmailItem } from '../../application/common/email/emailTemplates.js'
import { EmailPolicy } from '../../domain/rules/emailPolicy.js'
import type { NotificationKind } from '../../domain/enums.js'
import type { Settings } from '../../config/settings.js'
import type { AppPrismaClient } from '../persistence/prisma.js'
import type { Logger } from '../logger.js'

const BatchSize = 500
const DigestItems = 10

interface Person { id: string; email: string; name: string; isActive: boolean }

/** The local wall-clock parts of an instant in a time zone. */
function zonedParts(at: Date, timeZone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short',
  }).formatToParts(at).map((p) => [p.type, p.value]))
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
  return { year: +parts.year, month: +parts.month, day: +parts.day, hour: +parts.hour, minute: +parts.minute, second: +parts.second, weekday }
}

/** The UTC instant of a local wall-clock time in a zone. */
function zonedToUtc(year: number, month: number, day: number, hour: number, timeZone: string): Date {
  let guess = Date.UTC(year, month - 1, day, hour)
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(new Date(guess), timeZone)
    const shown = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
    guess += Date.UTC(year, month - 1, day, hour) - shown
  }
  return new Date(guess)
}

/**
 * Sends e-mail in the background, so no page ever waits for a mail server. The notifications table is the outbox:
 * only notifications that were committed get e-mailed, each person's new ones go out as one message, and a failed
 * send is retried on the next cycle. Once a week it also sends the digest.
 */
export class EmailDispatcher {
  private timer: NodeJS.Timeout | null = null
  private running = false

  constructor(private readonly db: AppPrismaClient, private readonly sender: EmailSender, private readonly settings: Settings['email'], private readonly logger: Logger) {}

  start(): void {
    if (this.settings.mode === 'Off') {
      this.logger.info('E-mail is off; notifications stay in the app.')
      return
    }
    const interval = Math.max(5, this.settings.dispatchIntervalSeconds) * 1000
    const tick = async () => {
      if (this.running) return
      this.running = true
      try {
        await this.runCycle()
      } catch (error) {
        this.logger.error({ err: error }, 'The e-mail cycle failed; it will run again.')
      } finally {
        this.running = false
      }
    }
    void tick()
    this.timer = setInterval(() => void tick(), interval)
    this.timer.unref()
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  async runCycle(now = new Date()): Promise<void> {
    await this.sendUpdates(now)
    await this.sendWeeklyDigestsIfDue(now)
  }

  private async people(ids: string[] | null): Promise<Map<string, Person>> {
    const users = await this.db.user.findMany({
      where: ids ? { id: { in: ids } } : undefined,
      select: { id: true, email: true, firstName: true, lastName: true, isActive: true },
    })
    return new Map(users.map((u) => [u.id, { id: u.id, email: u.email, name: `${u.firstName} ${u.lastName}`.trim(), isActive: u.isActive }]))
  }

  async sendUpdates(now: Date): Promise<void> {
    const pending = await this.db.notification.findMany({ where: { emailHandledAt: null }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: BatchSize })
    if (pending.length === 0) return
    const recipientIds = [...new Set(pending.map((n) => n.recipientUserId))]
    const people = await this.people(recipientIds)
    const preferences = new Map((await this.db.emailPreference.findMany({ where: { userId: { in: recipientIds } } })).map((p) => [p.userId, p]))
    const oldest = new Date(now.getTime() - this.settings.maxAgeHours * 3_600_000)

    for (const recipientId of recipientIds) {
      const group = pending.filter((n) => n.recipientUserId === recipientId)
      const wantsEmails = preferences.get(recipientId)?.notificationsByEmail ?? true
      const person = people.get(recipientId)
      const send = person?.isActive
        ? group.filter((n) => n.createdAt >= oldest && EmailPolicy.shouldEmail(n.kind as NotificationKind, wantsEmails))
        : []
      if (send.length > 0) {
        const items: EmailItem[] = send.map((n) => ({ title: n.title, body: n.body, link: n.link }))
        try {
          await this.sender.send(EmailTemplates.updates(person!.email, person!.name, items, this.settings.appBaseUrl))
        } catch (error) {
          // Left unhandled, so the next cycle retries this person's e-mail.
          this.logger.warn({ err: error, userId: recipientId }, 'E-mail failed; retrying next cycle.')
          continue
        }
      }
      // Sent, or deliberately not e-mailed (choice, kind, inactive account, too old): never looked at again.
      await this.db.notification.updateMany({ where: { id: { in: group.map((n) => n.id) }, emailHandledAt: null }, data: { emailHandledAt: now } })
    }
  }

  async sendWeeklyDigestsIfDue(now: Date): Promise<void> {
    const local = zonedParts(now, this.settings.timeZone)
    if (local.weekday !== this.settings.digestDay || local.hour < this.settings.digestHour) return
    // The start of today's digest window, in UTC: a digest sent after it means this week is done.
    const windowStart = zonedToUtc(local.year, local.month, local.day, this.settings.digestHour, this.settings.timeZone)
    const people = await this.people(null)
    const preferences = new Map((await this.db.emailPreference.findMany()).map((p) => [p.userId, p]))
    for (const person of [...people.values()].filter((p) => p.isActive)) {
      const preference = preferences.get(person.id)
      if (preference && (!preference.weeklyDigestByEmail || (preference.lastDigestSentAt && preference.lastDigestSentAt >= windowStart))) continue
      const unread = await this.db.notification.findMany({
        where: { recipientUserId: person.id, readAt: null }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: DigestItems,
        select: { title: true, body: true, link: true },
      })
      try {
        await this.sender.send(EmailTemplates.weeklyDigest(person.email, person.name, unread, this.settings.appBaseUrl))
      } catch (error) {
        this.logger.warn({ err: error, userId: person.id }, 'Weekly digest failed; retrying next cycle.')
        continue
      }
      await this.db.emailPreference.upsert({
        where: { userId: person.id },
        create: { userId: person.id, notificationsByEmail: true, weeklyDigestByEmail: true, lastDigestSentAt: now },
        update: { lastDigestSentAt: now },
      })
    }
  }
}
