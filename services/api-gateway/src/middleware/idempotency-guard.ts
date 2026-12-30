// middleware/idempotency-guard.ts
// Redis distributed lock preventing double-spend on duplicate telecom callbacks.

import { Request, Response, NextFunction } from "express";
import { hashIdempotencyKey, generateIdempotencyKey } from "@kpay/crypto-security";
import { createClient } from "ioredis";

let redis: ReturnType<typeof createClient> | null = null;

function getRedis() {
  if (!redis) {
    redis = createClient({ url: process.env.REDIS_URL ?? "redis://localhost:6379" });
  }
  return redis;
}

export interface IdempotencyContext {
  key: string;
  lockKey: string;
  isDuplicate: boolean;
}

/**
 * idempotencyGuard checks the idempotency key against Redis.
 * - First request with a key: acquires lock, sets "processing", proceeds.
 * - Duplicate while processing: returns 409.
 * - Completed: returns cached result if stored.
 */
export function idempotencyGuard(
  keyHeader = "Idempotency-Key",
) {
  return async function guard(req: Request, res: Response, next: NextFunction): Promise<void> {
    const rawKey = req.headers[keyHeader] as string | undefined;
    if (!rawKey) {
      // No idempotency key -> proceed without locking (safe for idempotent GETs)
      (req as any).__idempotency = { key: generateIdempotencyKey(), isDuplicate: false };
      next();
      return;
    }

    const lockKey = hashIdempotencyKey(rawKey);
    const client = getRedis();
    const processingKey = `${lockKey}:processing`;
    const resultKey = `${lockKey}:result`;

    // Check if a result is already cached
    try {
      const cached = await client.get(resultKey);
      if (cached) {
        res.status(200).set("X-Idempotency-Replayed", "true").json(JSON.parse(cached));
        return;
      }

      // Try to acquire the processing lock (NX = only if not exists, EX = ttl)
      const acquired = await client.set(processingKey, "1", "NX", "EX", 300);
      if (!acquired) {
        res.status(409).json({
          error: "idempotency_conflict",
          message: "request with this idempotency key is already being processed",
        });
        return;
      }

      (req as any).__idempotency = {
        key: rawKey,
        lockKey,
        isDuplicate: false,
      };
      next();
    } catch (err) {
      // Redis unavailable: fail open for safety but log via request id
      (req as any).__idempotency = { key: rawKey, lockKey: "", isDuplicate: false };
      next();
    }
  };
}

/**
 * Mark the idempotency key as completed and cache the JSON result for replay.
 */
export async function completeIdempotency(req: Request, result: unknown, ttlSeconds = 86400): Promise<void> {
  const ctx = (req as any).__idempotency;
  if (!ctx || ctx.isDuplicate || !ctx.lockKey) return;
  const client = getRedis();
  try {
    const pipeline = client.pipeline();
    pipeline.set(`${ctx.lockKey}:result`, JSON.stringify(result), "EX", ttlSeconds);
    pipeline.del(`${ctx.lockKey}:processing`);
    await pipeline.exec();
  } catch {
    // best-effort
  }
}

/**
 * Release the processing lock on failure (so a retry can proceed).
 */
export async function releaseIdempotencyLock(req: Request): Promise<void> {
  const ctx = (req as any).__idempotency;
  if (!ctx || !ctx.lockKey) return;
  const client = getRedis();
  try {
    await client.del(`${ctx.lockKey}:processing`);
  } catch {
    // best-effort
  }
}
