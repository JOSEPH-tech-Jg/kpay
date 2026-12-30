// qr-signer.ts
// EMVCo-compliant dynamic QR payload signing & verification.

import { createHmac, randomBytes } from "crypto";

const QR_VERSION = "01";
const QR_ENCODING = "01"; // UTF-8

export interface QrSignerOptions {
  merchantId: string;
  merchantName: string;
  merchantCity: string;
  countryCode: string = "KE";
  currencyCode: string = "KES";
  secretKey: string;
}

/**
 * Builds an EMVCo-compliant QR payload (static or dynamic).
 * TLV tags:
 *  00 - Payload Format Indicator
 *  01 - Point of Initiation Method (01=static, 02=dynamic)
 *  02 - Merchant Account Information (GUI: 00, merchant ID)
 *  52 - Merchant Category Code (0000 = undefined)
 *  53 - Transaction Currency (ISO 4217)
 *  54 - Transaction Amount (minor units)
 *  58 - Country Code
 *  59 - Merchant Name
 *  60 - Merchant City
 *  62 - Additional Data (template ID + signature)
 *  63 - CRC
 */
export function buildQrPayload(opts: QrSignerOptions & { amount?: string; type: "static" | "dynamic" }): string {
  const { merchantId, merchantName, merchantCity, countryCode, currencyCode, secretKey, type, amount } = opts;

  const poiMethod = type === "static" ? "01" : "02";

  let payload = "";
  payload += "0002" + QR_VERSION; // Payload Format Indicator
  payload += "0102" + poiMethod; // Point of Initiation Method

  // Merchant Account Information (tag 02): GUI(00) + merchant ID
  const gui = "00";
  const mi = "01" + padLen(merchantId) + merchantId;
  const ma = gui + mi;
  payload += "02" + padLen(ma) + ma;

  payload += "52040000"; // Merchant Category Code
  payload += "5303" + currencyCode; // Transaction Currency

  if (amount) {
    const amt = Number(amount).toFixed(2);
    payload += "54" + padLen(amt) + amt;
  }

  payload += "5802" + countryCode;
  payload += "59" + padLen(merchantName) + merchantName;
  payload += "60" + padLen(merchantCity) + merchantCity;

  // Additional data: template ID + signature
  const templateId = "01";
  const signature = signQr(payload + "62" + padLen(templateId + templateId.length.toString().padStart(2, "0")) + templateId, secretKey);
  const additionalData = templateId + padLen(signature) + signature;
  payload += "62" + padLen(additionalData) + additionalData;

  // CRC placeholder
  payload += "6304";
  const crc = computeCrc(payload);
  payload = payload.slice(0, -4) + crc;

  return payload;
}

function signQr(data: string, secretKey: string): string {
  return createHmac("sha256", secretKey).update(data).digest("hex").slice(0, 16);
}

function padLen(s: string): string {
  const len = s.length;
  return len < 10 ? "0" + len : String(len);
}

function computeCrc(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc << 1) ^ (crc & 0x10000 ? 0x1021 : 0);
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export interface VerifyQrResult {
  valid: boolean;
  merchantId?: string;
  amount?: string;
  reason?: string;
}

export function verifyQr(payload: string, secretKey: string): VerifyQrResult {
  try {
    // Re-derive expected CRC
    const crcProvided = payload.slice(-4);
    const crcBody = payload.slice(0, -4);
    const crcExpected = computeCrc(crcBody);
    if (crcExpected !== crcProvided) {
      return { valid: false, reason: "crc_mismatch" };
    }

    // Verify signature present in tag 62
    const sigIdx = payload.indexOf("62");
    if (sigIdx === -1) {
      return { valid: false, reason: "missing_signature" };
    }
    const sigLen = parseInt(payload.slice(sigIdx + 2, sigIdx + 4), 10);
    const signature = payload.slice(sigIdx + 4, sigIdx + 4 + sigLen);
    const expectedSig = signQr(crcBody.slice(0, sigIdx), secretKey);
    if (signature !== expectedSig) {
      return { valid: false, reason: "signature_mismatch" };
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: "parse_error" };
  }
}

export function generateDynamicQrId(): string {
  return "qr_" + randomBytes(12).toString("hex");
}
