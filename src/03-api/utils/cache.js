'use strict';

/**
 * A small in-memory cache with per-entry TTL (time to live).
 *
 * Demonstrates caching fundamentals: storing computed/fetched values, expiring
 * them, and tracking hit/miss stats. In production you'd reach for Redis when
 * you need a cache shared across multiple processes/servers — an in-memory
 * cache like this one is per-process only.
 */

class TTLCache {
  constructor({ defaultTtlMs = 30_000, maxEntries = 1000 } = {}) {
    this.defaultTtlMs = defaultTtlMs;
    this.maxEntries = maxEntries;
    this.map = new Map(); // key -> { value, expiresAt }
    this.hits = 0;
    this.misses = 0;
  }

  get(key) {
    const entry = this.map.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key); // lazily evict expired entries on read
      this.misses++;
      return undefined;
    }
    this.hits++;
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    // Naive size cap: drop the oldest inserted key (Map preserves insertion order).
    if (this.map.size >= this.maxEntries) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
    }
    this.map.set(key, { value, expiresAt: Date.now() + ttlMs });
    return value;
  }

  /** Get from cache, or compute via `producer`, cache, and return. */
  async wrap(key, producer, ttlMs) {
    const cached = this.get(key);
    if (cached !== undefined) return cached;
    const value = await producer();
    this.set(key, value, ttlMs);
    return value;
  }

  delete(key) {
    return this.map.delete(key);
  }

  clear() {
    this.map.clear();
  }

  stats() {
    const total = this.hits + this.misses;
    return {
      size: this.map.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: total ? +(this.hits / total).toFixed(3) : 0,
    };
  }
}

module.exports = { TTLCache, cache: new TTLCache() };
