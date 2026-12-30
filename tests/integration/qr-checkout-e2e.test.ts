// tests/integration/qr-checkout-e2e.test.ts
// End-to-end dynamic QR creation -> scan -> settlement.

import { describe, it, expect } from "vitest";
import { buildQrPayload, verifyQr, generateDynamicQrId } from "@kpay/crypto-security";
import { QrPayloadSchema, QrScanResultSchema } from "@kpay/shared-types";

describe("QR checkout e2e", () => {
  const secret = "dev-qr-secret";

  it("creates a dynamic EMVCo QR payload that verifies", () => {
    const qrId = generateDynamicQrId();
    const payload = buildQrPayload({
      merchantId: "mch_1",
      merchantName: "Demo Café",
      merchantCity: "Nairobi",
      countryCode: "KE",
      currencyCode: "KES",
      secretKey: secret,
      amount: "1250.00",
      type: "dynamic",
    });

    expect(typeof payload).toBe("string");
    expect(payload.length).toBeGreater(40);

    const valid = verifyQr(payload, secret);
    expect(valid.valid).toBe(true);
  });

  it("rejects tampered QR payloads", () => {
    const payload = buildQrPayload({
      merchantId: "mch_1",
      merchantName: "Demo Café",
      merchantCity: "Nairobi",
      countryCode: "KE",
      currencyCode: "KES",
      secretKey: secret,
      amount: "100.00",
      type: "static",
    });

    // Tamper with amount portion
    const tampered = payload.replace("100.00", "9999.00");
    const valid = verifyQr(tampered, secret);
    expect(valid.valid).toBe(false);
  });

  it("validates a QrPayload schema", () => {
    const result = QrPayloadSchema.safeParse({
      qrId: "qr_abc",
      type: "dynamic",
      payload: "KPAY|qr_abc|mch_1|100|KES",
      amount: "100",
      currency: "KES",
      merchantId: "mch_1",
      createdAt: new Date().toISOString(),
    });
    expect(result.success).toBe(true);
  });

  it("validates a QrScanResult schema", () => {
    const result = QrScanResultSchema.safeParse({
      qrId: "qr_abc",
      merchantId: "mch_1",
      merchantName: "Demo Café",
      amount: "100",
      currency: "KES",
      type: "dynamic",
    });
    expect(result.success).toBe(true);
  });
});
