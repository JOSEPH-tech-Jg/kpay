// kms-encrypt.ts
// AES-256-GCM field-level encryption for PII (National ID, PIN, etc.).

import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "crypto";

const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

export interface EncryptionOptions {
  key: Buffer | string; // 32 bytes
}

export interface EncryptedField {
  ciphertext: string; // base64
  iv: string; // base64
  tag: string; // base64
}

function toKeyBuffer(key: Buffer | string): Buffer {
  const buf = Buffer.isBuffer(key) ? key : Buffer.from(key, "utf8");
  if (buf.length !== KEY_LENGTH) {
    // Derive a 32-byte key deterministically from any input (not a KMS replacement)
    return createHashKey(buf);
  }
  return buf;
}

function createHashKey(input: Buffer): Buffer {
  const h = require("crypto").createHash("sha256").update(input).digest();
  return h;
}

/**
 * Encrypts a plaintext string with AES-256-GCM.
 */
export function encryptField(plaintext: string, opts: EncryptionOptions): EncryptedField {
  const key = toKeyBuffer(opts.key);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  cipher.setAAD(Buffer.from("kpay-pii", "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
  };
}

/**
 * Decrypts an EncryptedField back to plaintext.
 */
export function decryptField(enc: EncryptedField, opts: EncryptionOptions): string {
  const key = toKeyBuffer(opts.key);
  const iv = Buffer.from(enc.iv, "base64");
  const tag = Buffer.from(enc.tag, "base64");
  const ciphertext = Buffer.from(enc.ciphertext, "base64");
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAAD(Buffer.from("kpay-pii", "utf8"));
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plaintext.toString("utf8");
}

/**
 * Constant-time equality check for decrypted PINs/IDs.
 */
export function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export { ALGORITHM, KEY_LENGTH, IV_LENGTH, TAG_LENGTH };
