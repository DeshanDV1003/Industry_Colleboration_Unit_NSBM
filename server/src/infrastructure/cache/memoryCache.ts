import type { Cache } from '../../application/common/interfaces.js'
import type { CacheStats } from '../../application/common/monitoring.js'

interface Entry {
  value: unknown
  expiresAt: number
}

/**
 * An in-process cache with a time to live per key and a size cap. Each API instance has its own, so a value may be up
 * to its TTL old on another instance: use it only for data where that is fine (public figures, reference lists).
 * Concurrent misses for one key share a single load.
 */
export class MemoryCache implements Cache {
  private readonly entries = new Map<string, Entry>()
  private readonly loading = new Map<string, Promise<unknown>>()
  private hits = 0
  private misses = 0

  constructor(private readonly maxEntries = 500, private readonly now: () => number = Date.now) {}

  async getOrSet<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
    const entry = this.entries.get(key)
    if (entry && entry.expiresAt > this.now()) {
      this.hits++
      return entry.value as T
    }
    this.misses++
    const pending = this.loading.get(key)
    if (pending) return pending as Promise<T>
    const promise = load()
      .then((value) => {
        if (this.entries.size >= this.maxEntries) this.evict()
        this.entries.set(key, { value, expiresAt: this.now() + ttlSeconds * 1000 })
        return value
      })
      .finally(() => this.loading.delete(key))
    this.loading.set(key, promise)
    return promise
  }

  invalidate(prefix: string): void {
    for (const key of [...this.entries.keys()]) if (key.startsWith(prefix)) this.entries.delete(key)
  }

  stats(): CacheStats {
    const total = this.hits + this.misses
    return { entries: this.entries.size, hits: this.hits, misses: this.misses, hitRate: total === 0 ? null : this.hits / total }
  }

  /** Drops expired entries, then the oldest ones, to make room. */
  private evict(): void {
    const now = this.now()
    for (const [key, entry] of this.entries) if (entry.expiresAt <= now) this.entries.delete(key)
    while (this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value
      if (oldest === undefined) break
      this.entries.delete(oldest)
    }
  }
}
