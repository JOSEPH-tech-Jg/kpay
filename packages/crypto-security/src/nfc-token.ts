// nfc-token.ts
// Host-Based Card Emulation (HCE) ephemeral tokens for NFC tap-to-pay.

import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const TOKEN_PREFIX = "hce_";

export interface NfcTokenOptions {
  accountId: string;
  deviceId: string;
  amount?: string;
  currency?: string;
  ttlSeconds?: number;
  secretKey: string;
}

export interface NfcToken {
  tokenId: string;
  accountId: string;
  deviceId: string;
  amount?: string;
  currency: string;
  issuedAt: number;
  expiresAt: number;
  signature: string;
}

export function generateNfcToken(opts: NfcTokenOptions): NfcToken {
  const { accountId, deviceId, amount, currency = "KES", ttlSeconds = 300, secretKey } = opts;
  const now = Math.floor(Date.now() / 1000);
  const tokenId = TOKEN_PREFIX + randomBytes(12).toString("hex");
  const issuedAt = now;
  const expiresAt = now + ttlSeconds;

  const payload = `${tokenId}|${accountId}|${deviceId}|${amount ?? ""}|${currency}|${issuedAt}|${expiresAt}`;
  const signature = createHmac("sha256", secretKey).update(payload).digest("hex");

  return { tokenId, accountId, deviceId, amount, currency, issuedAt, expiresAt, signature };
}

export interface VerifyNfcTokenResult {
  valid: boolean;
  token?: NfcToken;
  reason?: string;
}

export function verifyNfcToken(token: NfcToken, secretKey: string): VerifyNfcTokenResult {
  const now = Math.floor(Date.now() / 1000);
  if (now > token.expiresAt) {
    return { valid: false, reason: "token_expired" };
  }

  const payload = `${token.tokenId}|${token.accountId}|${token.deviceId}|${token.amount ?? ""}|${token.currency}|${token.issuedAt}|${token.expiresAt}`;
  const expectedSig = createHmac("sha256", secretKey).update(payload).digest("hex");
  if (!timingSafeEqual(Buffer.from(token.signature, "hex"), Buffer.from(expectedSig, "hex"))) {
    return { valid: false, reason: "signature_mismatch" };
  }

  return { valid: true, token };
}

export function parseNfcToken(raw: string): NfcToken | null {
  try {
    const [tokenId, accountId, deviceId, amount, currency, issuedAt, expiresAt, signature] = raw.split("|");
    if (!tokenId || !accountId || !deviceId || !currency || !issuedAt || !expiresAt || !signature) {
      return null;
    }
    return {
      tokenId,
      accountId,
      deviceId,
      amount: amount || undefined,
      currency,
      issuedAt: Number(issuedAt),
      expiresAt: Number(expiresAt),
      signature,
    };
  } catch {
    return null;
  }
}
