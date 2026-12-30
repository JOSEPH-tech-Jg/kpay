// routes/webhooks/mpesa.webhook.ts
// Daraja STK, C2B & B2C async callbacks.

import { Router } from "express";
import { z } from "zod";
import { rateLimiter } from "../../middleware/rate-limiter";
import { telecomIpWhitelist } from "../../middleware/telecom-ip-whitelist";
import { idempotencyGuard, completeIdempotency, releaseIdempotencyLock } from "../../middleware/idempotency-guard";
import { MpesaCallbackSchema } from "@kpay/shared-types";

const router = Router();

// IP whitelist for Safaricom callbacks
router.use(
  telecomIpWhitelist({
    allowedCidrs: (process.env.MPESA_CALLBACK_IPS ?? "127.0.0.1/32").split(","),
  }),
);
router.use(rateLimiter({ maxRequests: 600, windowSeconds: 60 }));

// POST /webhooks/mpesa/stk - STK Push result callback
router.post(
  "/stk",
  idempotencyGuard(),
  async (req, res) => {
    try {
      const callback = MpesaCallbackSchema.parse(req.body);
      const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc } = callback;

      // Acknowledge receipt to Daraja immediately (Safaricom expects 200 quickly)
      res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });

      // Process asynchronously (in production, enqueue a settlement job)
      if (ResultCode === 0) {
        console.log("[M-Pesa STK] success:", { MerchantRequestID, CheckoutRequestID });
      } else {
        console.log("[M-Pesa STK] failed:", { MerchantRequestID, CheckoutRequestID, ResultDesc });
      }
    } catch (err) {
      await releaseIdempotencyLock(req);
      res.status(400).json({ error: "invalid_callback", message: String(err) });
    }
  },
);

// POST /webhooks/mpesa/c2b - C2B (customer to business) validation/confirmation
router.post("/c2b", idempotencyGuard(), async (req, res) => {
  try {
    z.object({
      TransID: z.string(),
      TransTime: z.string(),
      TransAmount: z.string(),
      BusinessShortCode: z.string(),
      BillRefNumber: z.string(),
      InvoiceNumber: z.string(),
      OrgAccountBalance: z.string(),
      ThirdPartyTransID: z.string(),
      MSISDN: z.string(),
      FirstName: z.string().optional(),
      MiddleName: z.string().optional(),
      LastName: z.string().optional(),
    }).parse(req.body);

    res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (err) {
    await releaseIdempotencyLock(req);
    res.status(400).json({ error: "invalid_callback", message: String(err) });
  }
});

// POST /webhooks/mpesa/b2c - B2C (business to customer) result
router.post("/b2c", idempotencyGuard(), async (req, res) => {
  try {
    z.object({
      ResultCode: z.number(),
      ResultDesc: z.string(),
      OriginatorConversationID: z.string(),
      ConversationID: z.string(),
      TransactionID: z.string().optional(),
    }).parse(req.body);

    res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (err) {
    await releaseIdempotencyLock(req);
    res.status(400).json({ error: "invalid_callback", message: String(err) });
  }
});

export default router;
