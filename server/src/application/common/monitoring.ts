/** Performance figures the System health page shows. Infrastructure measures them; the application only reads. */

export interface RouteSnapshot {
  method: string
  route: string
  count: number
  errors4xx: number
  errors5xx: number
  averageMs: number
  maxMs: number
  p95Ms: number | null
}

export interface MetricsSnapshot {
  startedAt: Date
  uptimeSeconds: number
  requests: { total: number; errors4xx: number; errors5xx: number; perMinute: number; slow: number }
  latency: { averageMs: number | null; p95Ms: number | null }
  process: { rssMb: number; heapUsedMb: number; heapTotalMb: number; cpuUserSeconds: number; cpuSystemSeconds: number; nodeVersion: string }
  eventLoop: { meanMs: number; p99Ms: number; maxMs: number }
  database: { queries: number; averageMs: number | null; slowQueries: number }
  slowestRoutes: RouteSnapshot[]
  busiestRoutes: RouteSnapshot[]
}

export interface CacheStats {
  entries: number
  hits: number
  misses: number
  hitRate: number | null
}

/** Reads the running process's performance figures. */
export interface PerformanceMonitor {
  metrics(): MetricsSnapshot
  cache(): CacheStats
}
