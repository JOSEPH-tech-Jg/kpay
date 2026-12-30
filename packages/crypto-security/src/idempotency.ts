// idempotency.ts
// Deterministic idempotency key hashing for distributed lock prevention of double-spend.

import { createHash, randomBytes, timingSafeEqual } from "crypto";

export interface IdempotencyOptions {
  key: string;
  ttlSeconds?: number;
}

/**
 * Hashes an idempotency key into a fixed-length deterministic lock key.
 * Uses SHA-256 + a namespace prefix so different services can share Redis safely.
 */
export function hashIdempotencyKey(key: string, namespace = "kpay:idem"): string {
  const digest = createHash("sha256").update(key).digest("hex");
  return `${namespace}:${digest}`;
}

/**
 * Generates a fresh, cryptographically random idempotency key.
 */
export function generateIdempotencyKey(prefix = "idem"): string {
  return `${prefix}_${randomBytes(16).toString("hex")}`;
}

/**
 * Constant-time comparison of two idempotency keys/locks.
 */
export function compareIdempotencyKeys(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export interface IdempotencyRecord {
  key: string;
  status: "pending" | "completed" | "failed";
  result?: unknown;
  createdAt: number;
  updatedAt: number;
}

export function makeIdempotencyRecord(key: string, status: IdempotencyRecord["status"]): IdempotencyRecord {
  const now = Date.now();
  return { key, status, createdAt: now, updatedAt: now };
}
