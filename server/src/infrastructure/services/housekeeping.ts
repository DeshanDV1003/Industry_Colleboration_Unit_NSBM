import type { Clock } from '../../application/common/interfaces.js'
import type { Logger } from '../logger.js'
import type { AppPrismaClient } from '../persistence/prisma.js'

const IntervalMs = 60 * 60_000
/** Ended sessions are kept a week (for "where was I signed in" questions), then removed. */
const EndedSessionDays = 7

/**
 * Hourly clean-up: removes sessions that ended more than a week ago and routine activity entries older than the
 * retention period. Security and admin audit entries are never removed.
 */
export class Housekeeping {
  private timer: NodeJS.Timeout | null = null

  constructor(private readonly db: AppPrismaClient, private readonly clock: Clock, private readonly activityRetentionDays: number,
    private readonly logger: Logger) {}

  start(): void {
    void this.run()
    this.timer = setInterval(() => void this.run(), IntervalMs)
    this.timer.unref()
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  async run(): Promise<void> {
    try {
      const now = this.clock.utcNow().getTime()
      const sessionCutoff = new Date(now - EndedSessionDays * 86_400_000)
      const sessions = await this.db.userSession.deleteMany({
        where: { OR: [{ expiresAt: { lt: sessionCutoff } }, { revokedAt: { lt: sessionCutoff } }, { lastSeenAt: { lt: sessionCutoff } }] },
      })
      const activity = await this.db.auditEntry.deleteMany({
        where: { category: 'Activity', at: { lt: new Date(now - this.activityRetentionDays * 86_400_000) } },
      })
      if (sessions.count + activity.count > 0)
        this.logger.info(`Housekeeping removed ${sessions.count} ended sessions and ${activity.count} old activity entries.`)
    } catch (error) {
      this.logger.error({ err: error }, 'Housekeeping failed')
    }
  }
}
