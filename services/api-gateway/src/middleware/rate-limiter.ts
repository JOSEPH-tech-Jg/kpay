// middleware/rate-limiter.ts
// Sliding-window IP & MSISDN throttling via Redis.

import { Request, Response, NextFunction } from "express";
import { createClient } from "ioredis";

let redis: ReturnType<typeof createClient> | null = null;

function getRedis() {
  if (!redis) {
    redis = createClient({ url: process.env.REDIS_URL ?? "redis://localhost:6379" });
  }
  return redis;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * rateLimiter enforces a sliding-window rate limit per identifier (IP or MSISDN).
 * Default: 100 requests per minute per identifier.
 */
export function rateLimiter(opts: { windowSeconds?: number; maxRequests?: number; identifier?: (req: Request) => string } = {}) {
  const windowSeconds = opts.windowSeconds ?? 60;
  const maxRequests = opts.maxRequests ?? 100;
  const identify = opts.identifier ?? ((req) => req.ip ?? "unknown");

  return async function limit(req: Request, res: Response, next: NextFunction): Promise<void> {
    const id = identify(req);
    const key = `kpay:ratelimit:${id}`;
    const now = Date.now();
    const windowStart = now - windowSeconds * 1000;
    const client = getRedis();

    try {
      const pipeline = client.pipeline();
      // Remove timestamps outside the window
      pipeline.zremrangebyscore(key, 0, windowStart);
      // Count current requests in window
      pipeline.zcard(key);
      const results = await pipeline.exec();
      const count = (results?.[1] as number[]) ?? [0, 0][1];

      const current = Number(count[1]) ?? 0;
      if (current >= maxRequests) {
        const ttl = await client.zrange(key, 0, 0, "WITHSCORES");
        const oldest = Number(ttl?.[1] ?? now);
        const reset = oldest + windowSeconds * 1000;
        res.set({
          "X-RateLimit-Limit": String(maxRequests),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(reset / 1000)),
          "Retry-After": String(Math.ceil((reset - now) / 1000)),
        });
        res.status(429).json({ error: "rate_limited", message: "too many requests" });
        return;
      }

      // Add this request timestamp
      await client.zadd(key, String(now), `${now}:${Math.random()}`);
      await client.expire(key, windowSeconds + 10);

      res.set({
        "X-RateLimit-Limit": String(maxRequests),
        "X-RateLimit-Remaining": String(Math.max(0, maxRequests - current - 1)),
        "X-RateLimit-Reset": String(Math.ceil((now + windowSeconds * 1000) / 1000)),
      });
      next();
    } catch {
      // Redis unavailable: fail open
      next();
    }
  };
}

/**
 * Rate limit keyed by MSISDN (phone number) extracted from body or query.
 */
export function msisdnRateLimiter(opts: { windowSeconds?: number; maxRequests?: number } = {}) {
  return rateLimiter({
    ...opts,
    identifier: (req) => {
      const phone =
        req.body?.phoneNumber ??
        req.body?.customerPhone ??
        req.body?.msisdn ??
        req.query?.phoneNumber ??
        req.ip;
      return `msisdn:${phone}`;
    },
  });
}
