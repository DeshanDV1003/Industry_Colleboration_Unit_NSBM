import type { AppContext } from '../../common/interfaces.js'
import type { CacheStats, MetricsSnapshot } from '../../common/monitoring.js'

/** Everything the System health page shows: this process's performance and the platform's security picture. */
export interface SystemHealthDto {
  checkedAt: Date
  status: 'Healthy' | 'Degraded'
  /** Why the status is Degraded; empty when healthy. */
  warnings: string[]
  database: { reachable: boolean; pingMs: number | null }
  performance: MetricsSnapshot
  cache: CacheStats
  security: {
    activeSessions: number
    signedInPeople: number
    lockedAccounts: number
    failedSignIns24h: number
    accessDenied24h: number
    securityEvents24h: number
  }
  email: { pendingNotifications: number; oldestPendingMinutes: number | null }
}

const DegradedThresholds = { pingMs: 250, p95Ms: 1000, eventLoopP99Ms: 200, serverErrorShare: 0.02, pendingEmailMinutes: 60 }

/** The Unit admin's view of how the platform is running and whether anything needs attention. */
export async function getSystemHealth(ctx: AppContext): Promise<SystemHealthDto> {
  const now = ctx.clock.utcNow()
  const dayAgo = new Date(now.getTime() - 24 * 3_600_000)

  let pingMs: number | null = null
  try {
    const started = performance.now()
    await ctx.db.$queryRaw`SELECT 1`
    pingMs = Math.round((performance.now() - started) * 10) / 10
  } catch {
    pingMs = null
  }

  const activeWhere = { revokedAt: null, expiresAt: { gt: now } }
  const [activeSessions, signedIn, lockedAccounts, failedSignIns24h, accessDenied24h, securityEvents24h, pending, oldest] = await Promise.all([
    ctx.db.userSession.count({ where: activeWhere }),
    ctx.db.userSession.findMany({ where: activeWhere, distinct: ['userId'], select: { userId: true } }),
    ctx.db.user.count({ where: { lockedUntil: { gt: now } } }),
    ctx.db.auditEntry.count({ where: { category: 'Security', action: 'auth.sign-in-failed', at: { gte: dayAgo } } }),
    ctx.db.auditEntry.count({ where: { category: 'Security', action: { in: ['auth.access-denied', 'auth.csrf-rejected'] }, at: { gte: dayAgo } } }),
    ctx.db.auditEntry.count({ where: { category: 'Security', at: { gte: dayAgo } } }),
    ctx.db.notification.count({ where: { emailHandledAt: null } }),
    ctx.db.notification.findFirst({ where: { emailHandledAt: null }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
  ])

  const performanceSnapshot = ctx.monitor.metrics()
  const oldestPendingMinutes = oldest ? Math.round((now.getTime() - oldest.createdAt.getTime()) / 60_000) : null

  const warnings: string[] = []
  if (pingMs === null) warnings.push('The database did not answer.')
  else if (pingMs > DegradedThresholds.pingMs) warnings.push(`The database is slow to answer (${pingMs} ms).`)
  const { p95Ms } = performanceSnapshot.latency
  if (p95Ms !== null && p95Ms > DegradedThresholds.p95Ms) warnings.push(`95% of requests take up to ${p95Ms} ms.`)
  if (performanceSnapshot.eventLoop.p99Ms > DegradedThresholds.eventLoopP99Ms) warnings.push('The server is busy (event-loop delay is high).')
  const { total, errors5xx } = performanceSnapshot.requests
  if (total >= 50 && errors5xx / total > DegradedThresholds.serverErrorShare) warnings.push(`${errors5xx} requests failed with a server error.`)
  if (oldestPendingMinutes !== null && oldestPendingMinutes > DegradedThresholds.pendingEmailMinutes)
    warnings.push(`E-mail notifications have been waiting for ${oldestPendingMinutes} minutes.`)

  return {
    checkedAt: now,
    status: warnings.length === 0 ? 'Healthy' : 'Degraded',
    warnings,
    database: { reachable: pingMs !== null, pingMs },
    performance: performanceSnapshot,
    cache: ctx.monitor.cache(),
    security: { activeSessions, signedInPeople: signedIn.length, lockedAccounts, failedSignIns24h, accessDenied24h, securityEvents24h },
    email: { pendingNotifications: pending, oldestPendingMinutes },
  }
}
