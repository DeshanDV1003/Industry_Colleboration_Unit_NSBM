import { describe, expect, it } from 'vitest'
import { describeDevice } from '../../src/application/features/sessions/sessionDtos.js'
import { MemoryCache } from '../../src/infrastructure/cache/memoryCache.js'
import { csrfTokenFor, csrfTokenMatches, sessionKey } from '../../src/infrastructure/identity/sessionStore.js'
import { Metrics } from '../../src/infrastructure/monitoring/metrics.js'

describe('session tokens and CSRF', () => {
  const token = 'a-random-session-token'
  const secret = 'a-server-secret-of-sufficient-length'

  it('stores only a hash of the session token', () => {
    expect(sessionKey(token)).toMatch(/^[0-9a-f]{64}$/)
    expect(sessionKey(token)).not.toContain(token)
    expect(sessionKey(token)).toBe(sessionKey(token))
  })

  it('accepts the CSRF token made for this session only', () => {
    const csrf = csrfTokenFor(token, secret)
    expect(csrfTokenMatches(token, secret, csrf)).toBe(true)
    expect(csrfTokenMatches('another-session', secret, csrf)).toBe(false)
    expect(csrfTokenMatches(token, 'another-secret-of-sufficient-length', csrf)).toBe(false)
    expect(csrfTokenMatches(token, secret, undefined)).toBe(false)
    expect(csrfTokenMatches(token, secret, csrf.slice(0, -1))).toBe(false)
  })
})

describe('memory cache', () => {
  it('serves a value until its time to live ends', async () => {
    let now = 0
    const cache = new MemoryCache(10, () => now)
    let loads = 0
    const load = async () => ++loads
    expect(await cache.getOrSet('k', 60, load)).toBe(1)
    now = 59_000
    expect(await cache.getOrSet('k', 60, load)).toBe(1)
    now = 60_001
    expect(await cache.getOrSet('k', 60, load)).toBe(2)
    expect(cache.stats()).toMatchObject({ hits: 1, misses: 2 })
  })

  it('shares one load between concurrent misses', async () => {
    const cache = new MemoryCache()
    let loads = 0
    const load = () => new Promise<number>((resolve) => setTimeout(() => resolve(++loads), 5))
    const values = await Promise.all([cache.getOrSet('k', 60, load), cache.getOrSet('k', 60, load), cache.getOrSet('k', 60, load)])
    expect(values).toEqual([1, 1, 1])
    expect(loads).toBe(1)
  })

  it('invalidates by prefix and never grows past its cap', async () => {
    const cache = new MemoryCache(3)
    for (const key of ['public:a', 'public:b', 'catalogue:c']) await cache.getOrSet(key, 60, async () => key)
    cache.invalidate('public:')
    expect(cache.stats().entries).toBe(1)
    for (let i = 0; i < 10; i++) await cache.getOrSet(`k${i}`, 60, async () => i)
    expect(cache.stats().entries).toBeLessThanOrEqual(3)
  })

  it('does not cache a failed load', async () => {
    const cache = new MemoryCache()
    await expect(cache.getOrSet('k', 60, async () => { throw new Error('down') })).rejects.toThrow('down')
    expect(await cache.getOrSet('k', 60, async () => 'ok')).toBe('ok')
  })
})

describe('request metrics', () => {
  it('counts requests, errors and slow requests per route', () => {
    const metrics = new Metrics(1000)
    metrics.recordRequest('GET', '/api/v1/a', 200, 10)
    metrics.recordRequest('GET', '/api/v1/a', 404, 20)
    metrics.recordRequest('POST', '/api/v1/b', 500, 1500)
    metrics.recordQuery(3)
    const s = metrics.snapshot()
    expect(s.requests).toMatchObject({ total: 3, errors4xx: 1, errors5xx: 1, slow: 1, perMinute: 3 })
    expect(s.slowestRoutes[0]).toMatchObject({ method: 'POST', route: '/api/v1/b', count: 1, errors5xx: 1 })
    expect(s.busiestRoutes[0]).toMatchObject({ method: 'GET', route: '/api/v1/a', count: 2, averageMs: 15 })
    expect(s.database.queries).toBe(1)
    expect(metrics.isSlow(999)).toBe(false)
    expect(metrics.isSlow(1000)).toBe(true)
  })

  it('exports Prometheus text with escaped labels', () => {
    const metrics = new Metrics(1000)
    metrics.recordRequest('GET', '/api/v1/"odd"', 200, 5)
    const text = metrics.prometheus()
    expect(text).toContain('# TYPE icu_http_requests_total counter')
    expect(text).toContain('route="/api/v1/\\"odd\\""')
  })
})

describe('device names for the session list', () => {
  it.each([
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Chrome on Windows'],
    ['Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0', 'Edge on Windows'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'Safari on iPhone'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 14.0; rv:133.0) Gecko/20100101 Firefox/133.0', 'Firefox on macOS'],
    ['Python-urllib/3.13', 'App or script'],
    [null, 'Unknown device'],
  ])('%s → %s', (agent, expected) => {
    expect(describeDevice(agent)).toBe(expected)
  })
})
