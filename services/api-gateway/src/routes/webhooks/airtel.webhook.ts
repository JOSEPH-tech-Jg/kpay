// routes/webhooks/airtel.webhook.ts
// Airtel Money async callbacks.

import { Router } from "express";
import { z } from "zod";
import { rateLimiter } from "../../middleware/rate-limiter";
import { telecomIpWhitelist } from "../../middleware/telecom-ip-whitelist";
import { idempotencyGuard, releaseIdempotencyLock } from "../../middleware/idempotency-guard";

const router = Router();

router.use(
  telecomIpWhitelist({
    allowedCidrs: (process.env.AIRTEL_CALLBACK_IPS ?? "127.0.0.1/32").split(","),
  }),
);
router.use(rateLimiter({ maxRequests: 600, windowSeconds: 60 }));

router.post(
  "/",
  idempotencyGuard(),
  async (req, res) => {
    try {
      z.object({
        transactionId: z.string(),
        status: z.string(),
        externalReference: z.string(),
        amount: z.string(),
        signature: z.string(),
      }).parse(req.body);

      res.status(200).json({ status: "accepted" });
    } catch (err) {
      await releaseIdempotencyLock(req);
      res.status(400).json({ error: "invalid_callback", message: String(err) });
    }
  },
);

export default router;
