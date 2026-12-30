// adapters/qr-emvco.adapter.ts
// Static & dynamic EMVCo QR generator/parser.

import { buildQrPayload, verifyQr, generateDynamicQrId } from "@kpay/crypto-security";
import { logger } from "../logger";

export interface QrEmvcoConfig {
  merchantId: string;
  merchantName: string;
  merchantCity: string;
  countryCode?: string;
  currencyCode?: string;
  secretKey: string;
}

export class QrEmvcoAdapter {
  constructor(private readonly config: QrEmvcoConfig) {}

  generateQR(input: {
    merchantId?: string;
    amount?: string;
    currency?: string;
    terminalId?: string;
    storeId?: string;
    type?: "static" | "dynamic";
  }): {
    qrId: string;
    type: string;
    payload: string;
    amount: string | undefined;
    currency: string;
    merchantId: string;
    expiresAt?: string;
  } {
    const type = input.type ?? "dynamic";
    const qrId = generateDynamicQrId();
    const merchantId = input.merchantId ?? this.config.merchantId;
    const currency = input.currency ?? this.config.currencyCode ?? "KES";

    const payload = buildQrPayload({
      merchantId,
      merchantName: this.config.merchantName,
      merchantCity: this.config.merchantCity,
      countryCode: this.config.countryCode ?? "KE",
      currencyCode: currency,
      secretKey: this.config.secretKey,
      amount: input.amount,
      type,
    });

    return {
      qrId,
      type,
      payload,
      amount: input.amount,
      currency,
      merchantId,
      expiresAt: type === "dynamic" ? new Date(Date.now() + 3600 * 1000).toISOString() : undefined,
    };
  }

  verifyPayload(payload: string): { valid: boolean; reason?: string } {
    try {
      return verifyQr(payload, this.config.secretKey);
    } catch (err) {
      logger.error(err, "qr verification failed");
      return { valid: false, reason: "verification_error" };
    }
  }

  parsePayload(payload: string): { qrId?: string; merchantId?: string; amount?: string } {
    // Minimal EMVCo TLV parse for demo purposes
    const match = /qrId=([^&|]+)/.exec(payload);
    return {
      qrId: match?.[1],
    };
  }
}

export { QrEmvcoAdapter };
