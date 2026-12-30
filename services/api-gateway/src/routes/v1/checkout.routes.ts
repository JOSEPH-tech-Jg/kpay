// routes/v1/checkout.routes.ts
// Dynamic QR, NFC tap, STK Push initiation.

import { Router } from "express";
import { z } from "zod";
import { idempotencyGuard, completeIdempotency, releaseIdempotencyLock } from "../../middleware/idempotency-guard";
import { rateLimiter, msisdnRateLimiter } from "../../middleware/rate-limiter";
import { telecomIpWhitelist } from "../../middleware/telecom-ip-whitelist";
import { authJwt, requireBiometricBinding } from "../../middleware/auth-jwt";
import type { AuthRequest } from "../../middleware/auth-jwt";
import { InitiatePaymentInputSchema, QrScanResultSchema } from "@kpay/shared-types";

const router = Router();

// Apply rate limiting to all checkout routes
router.use(rateLimiter({ maxRequests: 120, windowSeconds: 60 }));

// POST /v1/checkout/initiate - initiate a payment (STK Push / Airtel / PesaLink / QR / NFC)
router.post(
  "/initiate",
  idempotencyGuard(),
  msisdnRateLimiter({ maxRequests: 30, windowSeconds: 60 }),
  async (req, res) => {
    try {
      const input = InitiatePaymentInputSchema.parse(req.body);
      const authReq = req as AuthRequest;

      // In production this delegates to the payment-rails-adapter service.
      // Here we scaffold a deterministic response for the dev sandbox.
      const paymentId = "pay_" + crypto.randomUUID?.().replace(/-/g, "") ?? Math.random().toString(36);

      const result = {
        paymentId,
        rail: input.rail,
        status: "initiated",
        externalReference: `ext_${paymentId}`,
        amount: input.amount,
        currency: input.currency,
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

// POST /v1/checkout/qr - generate a dynamic EMVCo QR for a merchant
router.post(
  "/qr",
  idempotencyGuard(),
  authJwt,
  async (req, res) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        res.status(401).json({ error: "unauthorized", message: "authentication required" });
        return;
      }

      const body = z.object({
        amount: z.string().optional(),
        currency: z.string().default("KES"),
        merchantId: z.string().uuid(),
        terminalId: z.string().optional(),
        storeId: z.string().optional(),
      }).parse(req.body);

      const { GenerateQrInputSchema } = await import("@kpay/shared-types");
      const input = GenerateQrInputSchema.parse({
        ...body,
        type: body.amount ? "dynamic" : "static",
      });

      const qrId = "qr_" + crypto.randomUUID?.().replace(/-/g, "") ?? Math.random().toString(36);

      const payload = {
        qrId,
        type: input.type,
        payload: `KPAY|${qrId}|${input.merchantId}|${input.amount ?? ""}|${input.currency}`,
        amount: input.amount,
        currency: input.currency,
        merchantId: input.merchantId,
        createdAt: new Date().toISOString(),
      };

      await completeIdempotency(req, payload);
      res.status(201).json(payload);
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

// GET /v1/checkout/qr/:qrId - scan/validate a QR payload
router.get("/qr/:qrId", rateLimiter({ maxRequests: 60, windowSeconds: 60 }), async (req, res) => {
  const { qrId } = req.params;
  if (!qrId) {
    res.status(400).json({ error: "validation_error", message: "qrId required" });
    return;
  }

  const result = {
    qrId,
    merchantId: "00000000-0000-0000-0000-000000000000",
    merchantName: "Demo Merchant",
    amount: "10000",
    currency: "KES",
    type: "dynamic",
  };
  res.json(result);
});

// POST /v1/checkout/nfc - issue an HCE ephemeral token for tap-to-pay
router.post(
  "/nfc",
  idempotencyGuard(),
  authJwt,
  requireBiometricBinding,
  async (req, res) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        res.status(401).json({ error: "unauthorized", message: "authentication required" });
        return;
      }

      const body = z.object({
        accountId: z.string().uuid(),
        amount: z.string().optional(),
        currency: z.string().default("KES"),
        deviceId: z.string().min(1),
      }).parse(req.body);

      const { generateNfcToken } = await import("@kpay/crypto-security");
      const token = generateNfcToken({
        accountId: body.accountId,
        deviceId: body.deviceId,
        amount: body.amount,
        currency: body.currency,
        secretKey: process.env.NFC_SECRET_KEY ?? "dev-nfc-secret",
      });

      await completeIdempotency(req, token);
      res.status(201).json(token);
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
