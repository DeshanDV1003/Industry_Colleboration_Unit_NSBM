import { monitorEventLoopDelay } from 'node:perf_hooks'
import type { MetricsSnapshot, RouteSnapshot } from '../../application/common/monitoring.js'

/** Latency buckets in milliseconds (upper bounds), as Prometheus histograms use them. */
const Buckets = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000]

interface RouteStats {
  method: string
  route: string
  count: number
  errors4xx: number
  errors5xx: number
  totalMs: number
  maxMs: number
  buckets: number[]
}

const round = (n: number, digits = 1) => Math.round(n * 10 ** digits) / 10 ** digits

/** The p-th percentile from bucket counts (the bucket's upper bound), or null with no data. */
function percentile(buckets: number[], count: number, p: number): number | null {
  if (count === 0) return null
  const target = Math.ceil(count * p)
  let seen = 0
  for (let i = 0; i < buckets.length; i++) {
    seen += buckets[i]
    if (seen >= target) return i < Buckets.length ? Buckets[i] : Buckets[Buckets.length - 1] * 2
  }
  return null
}

/**
 * Performance figures for this API process: requests per route (count, errors, latency histogram), slow requests,
 * database query timing, memory, CPU and event-loop delay. Kept in memory; restarts start from zero.
 */
export class Metrics {
  readonly startedAt = new Date()
  private readonly routes = new Map<string, RouteStats>()
  private readonly recent: number[] = [] // request timestamps of the last minute
  private slowRequests = 0
  private dbQueries = 0
  private dbTotalMs = 0
  private dbSlow = 0
  private readonly loop = monitorEventLoopDelay({ resolution: 20 })

  constructor(private readonly slowRequestMs: number) {
    this.loop.enable()
  }

  recordRequest(method: string, route: string, status: number, ms: number): void {
    const key = `${method} ${route}`
    let stats = this.routes.get(key)
    if (!stats) {
      stats = { method, route, count: 0, errors4xx: 0, errors5xx: 0, totalMs: 0, maxMs: 0, buckets: new Array(Buckets.length + 1).fill(0) }
      this.routes.set(key, stats)
    }
    stats.count++
    if (status >= 500) stats.errors5xx++
    else if (status >= 400) stats.errors4xx++
    stats.totalMs += ms
    stats.maxMs = Math.max(stats.maxMs, ms)
    const index = Buckets.findIndex((b) => ms <= b)
    stats.buckets[index === -1 ? Buckets.length : index]++
    if (ms >= this.slowRequestMs) this.slowRequests++
    const now = Date.now()
    this.recent.push(now)
    while (this.recent.length > 0 && this.recent[0] < now - 60_000) this.recent.shift()
  }

  isSlow(ms: number): boolean {
    return ms >= this.slowRequestMs
  }

  recordQuery(ms: number): void {
    this.dbQueries++
    this.dbTotalMs += ms
    if (ms >= 500) this.dbSlow++
  }

  snapshot(): MetricsSnapshot {
    const all = [...this.routes.values()]
    const total = all.reduce((n, r) => n + r.count, 0)
    const buckets = new Array(Buckets.length + 1).fill(0)
    for (const r of all) r.buckets.forEach((c, i) => (buckets[i] += c))
    const memory = process.memoryUsage()
    const cpu = process.cpuUsage()
    const toRoute = (r: RouteStats): RouteSnapshot => ({
      method: r.method, route: r.route, count: r.count, errors4xx: r.errors4xx, errors5xx: r.errors5xx,
      averageMs: round(r.totalMs / r.count), maxMs: round(r.maxMs), p95Ms: percentile(r.buckets, r.count, 0.95),
    })
    const mb = (bytes: number) => round(bytes / 1024 / 1024)
    return {
      startedAt: this.startedAt,
      uptimeSeconds: Math.round(process.uptime()),
      requests: {
        total,
        errors4xx: all.reduce((n, r) => n + r.errors4xx, 0),
        errors5xx: all.reduce((n, r) => n + r.errors5xx, 0),
        perMinute: this.recent.filter((t) => t >= Date.now() - 60_000).length,
        slow: this.slowRequests,
      },
      latency: {
        averageMs: total === 0 ? null : round(all.reduce((n, r) => n + r.totalMs, 0) / total),
        p95Ms: percentile(buckets, total, 0.95),
      },
      process: {
        rssMb: mb(memory.rss), heapUsedMb: mb(memory.heapUsed), heapTotalMb: mb(memory.heapTotal),
        cpuUserSeconds: round(cpu.user / 1e6), cpuSystemSeconds: round(cpu.system / 1e6), nodeVersion: process.version,
      },
      eventLoop: {
        meanMs: round(this.loop.mean / 1e6, 2), p99Ms: round(this.loop.percentile(99) / 1e6, 2), maxMs: round(this.loop.max / 1e6, 2),
      },
      database: { queries: this.dbQueries, averageMs: this.dbQueries === 0 ? null : round(this.dbTotalMs / this.dbQueries, 2), slowQueries: this.dbSlow },
      slowestRoutes: all.filter((r) => r.count > 0).map(toRoute).sort((a, b) => b.averageMs - a.averageMs).slice(0, 10),
      busiestRoutes: all.map(toRoute).sort((a, b) => b.count - a.count).slice(0, 10),
    }
  }

  /** The figures in Prometheus text format, for scraping by a monitoring system. */
  prometheus(): string {
    const lines: string[] = []
    const label = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    lines.push('# HELP icu_http_requests_total HTTP requests by route and status class.', '# TYPE icu_http_requests_total counter')
    for (const r of this.routes.values()) {
      const base = `method="${r.method}",route="${label(r.route)}"`
      lines.push(`icu_http_requests_total{${base},status="2xx_3xx"} ${r.count - r.errors4xx - r.errors5xx}`)
      lines.push(`icu_http_requests_total{${base},status="4xx"} ${r.errors4xx}`)
      lines.push(`icu_http_requests_total{${base},status="5xx"} ${r.errors5xx}`)
    }
    lines.push('# HELP icu_http_request_duration_ms Request duration.', '# TYPE icu_http_request_duration_ms histogram')
    for (const r of this.routes.values()) {
      const base = `method="${r.method}",route="${label(r.route)}"`
      let cumulative = 0
      Buckets.forEach((b, i) => {
        cumulative += r.buckets[i]
        lines.push(`icu_http_request_duration_ms_bucket{${base},le="${b}"} ${cumulative}`)
      })
      lines.push(`icu_http_request_duration_ms_bucket{${base},le="+Inf"} ${r.count}`)
      lines.push(`icu_http_request_duration_ms_sum{${base}} ${round(r.totalMs, 3)}`, `icu_http_request_duration_ms_count{${base}} ${r.count}`)
    }
    const s = this.snapshot()
    const gauge = (name: string, help: string, value: number | null) => {
      lines.push(`# HELP ${name} ${help}`, `# TYPE ${name} gauge`, `${name} ${value ?? 0}`)
    }
    gauge('icu_process_resident_memory_mb', 'Resident memory.', s.process.rssMb)
    gauge('icu_process_heap_used_mb', 'V8 heap in use.', s.process.heapUsedMb)
    gauge('icu_event_loop_delay_p99_ms', 'Event-loop delay, 99th percentile.', s.eventLoop.p99Ms)
    gauge('icu_uptime_seconds', 'Seconds since the process started.', s.uptimeSeconds)
    gauge('icu_db_queries_total', 'Database queries run.', s.database.queries)
    gauge('icu_db_query_average_ms', 'Average database query time.', s.database.averageMs)
    gauge('icu_http_slow_requests_total', 'Requests slower than the slow-request threshold.', s.requests.slow)
    return lines.join('\n') + '\n'
  }
}
