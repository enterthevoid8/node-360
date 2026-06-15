'use strict';

const config = require('../../config');

/**
 * A simple fixed-window rate limiter, implemented from scratch.
 *
 * Each client (keyed by IP by default) gets `max` requests per `windowMs`.
 * When exceeded, we respond 429 with a Retry-After header. Standard
 * RateLimit-* headers tell well-behaved clients their budget.
 *
 * Caveat: this state lives in this process's memory, so across multiple
 * instances you'd use a shared store (e.g. Redis). Good enough to learn the
 * mechanics and protect a single-process demo.
 */
function rateLimit(opts = {}) {
  const windowMs = opts.windowMs ?? config.rateLimit.windowMs;
  const max = opts.max ?? config.rateLimit.max;
  const keyOf = opts.keyGenerator ?? ((req) => req.ip);

  const buckets = new Map(); // key -> { count, resetAt }

  // Periodically sweep expired buckets so memory doesn't grow unbounded.
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, b] of buckets) if (now > b.resetAt) buckets.delete(key);
  }, windowMs);
  sweep.unref(); // don't keep the process alive just for the sweeper

  return function rateLimiter(req, res, next) {
    const key = keyOf(req);
    const now = Date.now();
    let bucket = buckets.get(key);

    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count++;
    const remaining = Math.max(0, max - bucket.count);

    res.setHeader('RateLimit-Limit', max);
    res.setHeader('RateLimit-Remaining', remaining);
    res.setHeader('RateLimit-Reset', Math.ceil((bucket.resetAt - now) / 1000));

    if (bucket.count > max) {
      res.setHeader('Retry-After', Math.ceil((bucket.resetAt - now) / 1000));
      return res.status(429).json({
        success: false,
        error: { message: 'Too many requests, please slow down.', statusCode: 429 },
      });
    }

    next();
  };
}

module.exports = rateLimit;
