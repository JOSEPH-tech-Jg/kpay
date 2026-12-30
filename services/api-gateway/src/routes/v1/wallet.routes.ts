// routes/v1/wallet.routes.ts
// P2P instant transfers, balance, statements.

import { Router } from "express";
import { z } from "zod";
import { idempotencyGuard, completeIdempotency, releaseIdempotencyLock } from "../../middleware/idempotency-guard";
import { rateLimiter } from "../../middleware/rate-limiter";
import { authJwt, requireBiometricBinding } from "../../middleware/auth-jwt";
import type { AuthRequest } from "../../middleware/auth-jwt";
import { TransferInputSchema } from "@kpay/shared-types";

const router = Router();

router.use(rateLimiter({ maxRequests: 120, windowSeconds: 60 }));

// GET /v1/wallet/balance
router.get("/balance", authJwt, async (req, res) => {
  const authReq = req as AuthRequest;
  if (!authReq.user) {
    res.status(401).json({ error: "unauthorized", message: "authentication required" });
    return;
  }

  const currency = (req.query.currency as string) ?? "KES";

  // Dev sandbox: deterministic balance derived from user id hash
  let hash = 0;
  for (const c of authReq.userId) hash = (hash << 5) - hash + c.charCodeAt(0);
  const balance = Math.abs(hash % 10000000).toString(); // minor units

  res.json({
    accountId: authReq.userId,
    currency,
    balance,
    reservedBalance: "0",
    availableBalance: balance,
    updatedAt: new Date().toISOString(),
  });
});

// GET /v1/wallet/statement
router.get("/statement", authJwt, async (req, res) => {
  const authReq = req as AuthRequest;
  if (!authReq.user) {
    res.status(401).json({ error: "unauthorized", message: "authentication required" });
    return;
  }

  const limit = Math.min(parseInt(String(req.query.limit ?? 50), 10), 1000);
  const offset = Math.max(parseInt(String(req.query.offset ?? 0), 10), 0);

  res.json({
    accountId: authReq.userId,
    transactions: [],
    limit,
    offset,
    total: 0,
  });
});

// POST /v1/wallet/transfer - P2P instant transfer
router.post(
  "/transfer",
  authJwt,
  requireBiometricBinding,
  idempotencyGuard(),
  msisdnRateLimiter({ maxRequests: 20, windowSeconds: 60 }),
  async (req, res) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        res.status(401).json({ error: "unauthorized", message: "authentication required" });
        return;
      }

      const input = TransferInputSchema.parse({
        ...req.body,
        fromAccountId: authReq.userId,
      });

      const transferId = "trf_" + crypto.randomUUID?.().replace(/-/g, "") ?? Math.random().toString(36);

      const result = {
        transferId,
        fromAccountId: input.fromAccountId,
        toAccountId: input.toAccountId,
        amount: input.amount,
        currency: input.currency,
        status: "completed",
        description: input.description,
        idempotencyKey: input.idempotencyKey,
        createdAt: new Date().toISOString(),
      };

      await completeIdempotency(req, result);
      res.status(201).json(result);
    } catch (err) {
      await releaseIdempotencyLock(req);
      if (err instanceof z.ZodError) {
        res.status(400).json({ error: "validation_error", issues: err.errors });
        return;
      }
      res.status(500).json({ error: "internal_error", message: String(err) });
    }
  },
);

export default router;
