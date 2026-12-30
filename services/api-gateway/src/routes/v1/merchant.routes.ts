// routes/v1/merchant.routes.ts
// Till/Paybill onboarding, POS terminals, splits.

import { Router } from "express";
import { z } from "zod";
import { authJwt } from "../../middleware/auth-jwt";
import type { AuthRequest } from "../../middleware/auth-jwt";
import { rateLimiter } from "../../middleware/rate-limiter";

const router = Router();

router.use(rateLimiter({ maxRequests: 120, windowSeconds: 60 }));

// GET /v1/merchant/profile
router.get("/profile", authJwt, async (req, res) => {
  const authReq = req as AuthRequest;
  if (!authReq.user) {
    res.status(401).json({ error: "unauthorized", message: "authentication required" });
    return;
  }

  res.json({
    merchantId: authReq.userId,
    businessName: "Demo Merchant",
    tillNumber: "888888",
    paybill: "999999",
    currency: "KES",
    status: "active",
    kycLevel: "full",
  });
});

// POST /v1/merchant/till - onboard a till
router.post(
  "/till",
  authJwt,
  async (req, res) => {
    const body = z.object({
      businessName: z.string().min(1),
      tillNumber: z.string().optional(),
    }).parse(req.body);

    res.status(201).json({
      merchantId: "mch_" + crypto.randomUUID?.().replace(/-/g, "") ?? Math.random().toString(36),
      ...body,
      status: "pending_kyc",
      createdAt: new Date().toISOString(),
    });
  },
);

// GET /v1/merchant/pos-terminals
router.get("/pos-terminals", authJwt, async (req, res) => {
  res.json({ terminals: [] });
});

// POST /v1/merchant/splits - configure payment splits
router.post(
  "/splits",
  authJwt,
  async (req, res) => {
    const body = z.object({
      orderId: z.string(),
      splits: z.array(
        z.object({ accountId: z.string(), percentage: z.number().min(0).max(100) }),
      ),
    }).parse(req.body);

    res.status(201).json({
      splitId: "split_" + crypto.randomUUID?.().replace(/-/g, "") ?? Math.random().toString(36),
      orderId: body.orderId,
      splits: body.splits,
      createdAt: new Date().toISOString(),
    });
  },
);

export default router;
