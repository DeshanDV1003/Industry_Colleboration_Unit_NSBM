/** Mirrors Features/System/SystemHealthDto. */
export interface RouteFigures {
  method: string
  route: string
  count: number
  errors4xx: number
  errors5xx: number
  averageMs: number
  maxMs: number
  p95Ms: number | null
}

export interface SystemHealth {
  checkedAt: string
  status: 'Healthy' | 'Degraded'
  warnings: string[]
  database: { reachable: boolean; pingMs: number | null }
  performance: {
    startedAt: string
    uptimeSeconds: number
    requests: { total: number; errors4xx: number; errors5xx: number; perMinute: number; slow: number }
    latency: { averageMs: number | null; p95Ms: number | null }
    process: { rssMb: number; heapUsedMb: number; heapTotalMb: number; cpuUserSeconds: number; cpuSystemSeconds: number; nodeVersion: string }
    eventLoop: { meanMs: number; p99Ms: number; maxMs: number }
    database: { queries: number; averageMs: number | null; slowQueries: number }
    slowestRoutes: RouteFigures[]
    busiestRoutes: RouteFigures[]
  }
  cache: { entries: number; hits: number; misses: number; hitRate: number | null }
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
