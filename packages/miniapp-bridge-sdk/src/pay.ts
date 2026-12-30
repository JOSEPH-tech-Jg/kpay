// pay.ts
// One-tap in-app checkout trigger for Mini-Apps.

import { KPayMiniAppBridge } from "./bridge";
import type { PayTriggerParams } from "@kpay/shared-types";

export interface CheckoutResult {
  ok: boolean;
  paymentId?: string;
  status?: string;
  error?: string;
}

/**
 * Triggers a one-tap checkout from within a Mini-App. Delegates to the
 * host consumer app which initiates the actual payment rail (STK/NFC/QR).
 */
export class MiniAppCheckout {
  constructor(private readonly bridge: KPayMiniAppBridge) {}

  async pay(params: PayTriggerParams): Promise<CheckoutResult> {
    try {
      const result = await this.bridge.call<{ paymentId: string; status: string }>(
        "pay.trigger",
        params,
      );
      return { ok: true, paymentId: result.paymentId, status: result.status };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }
}
