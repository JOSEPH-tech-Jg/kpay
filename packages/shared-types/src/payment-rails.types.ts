// payment-rails.types.ts
// Contracts for Kenyan & cross-border payment rails (Daraja, Airtel, PesaLink, QR, NFC).

import { z } from "zod";
import { CurrencySchema } from "./ledger.types";

export const PaymentRailSchema = z.enum(["mpesa", "airtel", "pesalink", "qr", "nfc", "crossborder"]);
export type PaymentRail = z.infer<typeof PaymentRailSchema>;

export const PaymentDirectionSchema = z.enum(["collection", "disbursement"]);
export type PaymentDirection = z.infer<typeof PaymentDirectionSchema>;

export const PaymentStatusSchema = z.enum([
  "initiated",
  "pending",
  "completed",
  "failed",
  "reversed",
  "timeout",
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

// ---- M-Pesa (Safaricom Daraja) ----
export const MpesaStkPushInputSchema = z.object({
  phoneNumber: z.string().regex(/^254\d{9}$/, "phone must be in international format 257XXXXXXXX"),
  amount: z.string().regex(/^\d+$/),
  accountReference: z.string().min(1).max(12),
  transactionDesc: z.string().min(1).max(13),
  callbackUrl: z.string().url(),
  idempotencyKey: z.string().min(1),
});
export type MpesaStkPushInput = z.infer<typeof MpesaStkPushInputSchema>;

export const MpesaStkPushResultSchema = z.object({
  checkoutRequestId: z.string(),
  merchantRequestId: z.string(),
  responseCode: z.string(),
  responseDescription: z.string(),
  customerMessage: z.string(),
});
export type MpesaStkPushResult = z.infer<typeof MpesaStkPushResultSchema>;

export const MpesaC2BResultSchema = z.object({
  conversationId: z.string(),
  originatorConversationId: z.string(),
  responseCode: z.string(),
  responseDescription: z.string(),
  transactionId: z.string().optional(),
});
export type MpesaC2BResult = z.infer<typeof MpesaC2BResultSchema>;

export const MpesaB2BResultSchema = z.object({
  conversationId: z.string(),
  responseCode: z.string(),
  responseDescription: z.string(),
  transactionId: z.string().optional(),
});
export type MpesaB2BResult = z.infer<typeof MpesaB2BResultSchema>;

export const MpesaCallbackSchema = z.object({
  MerchantRequestID: z.string(),
  CheckoutRequestID: z.string(),
  ResultCode: z.number().int(),
  ResultDesc: z.string(),
  CallbackMetadata: z
    .object({
      Item: z.array(
        z.object({
          Name: z.string(),
          Value: z.union([z.string(), z.number()]),
        }),
      ),
    })
    .optional(),
});
export type MpesaCallback = z.infer<typeof MpesaCallbackSchema>;

export const MpesaB2CCallbackSchema = z.object({
  ResultCode: z.number().int(),
  ResultDesc: z.string(),
  OriginatorConversationID: z.string(),
  ConversationID: z.string(),
  TransactionID: z.string().optional(),
});
export type MpesaB2CCallback = z.infer<typeof MpesaB2CCallbackSchema>;

// ---- Airtel Money ----
export const AirtelCollectInputSchema = z.object({
  customerPhone: z.string().regex(/^254\d{9}$/),
  amount: z.string().regex(/^\d+$/),
  country: z.string().default("KE"),
  currency: CurrencySchema.default("KES"),
  externalReference: z.string().min(1),
  callbackUrl: z.string().url(),
  idempotencyKey: z.string().min(1),
});
export type AirtelCollectInput = z.infer<typeof AirtelCollectInputSchema>;

export const AirtelDisburseInputSchema = z.object({
  customerPhone: z.string().regex(/^254\d{9}$/),
  amount: z.string().regex(/^\d+$/),
  country: z.string().default("KE"),
  currency: CurrencySchema.default("KES"),
  externalReference: z.string().min(1),
  narration: z.string().optional(),
  idempotencyKey: z.string().min(1),
});
export type AirtelDisburseInput = z.infer<typeof AirtelDisburseInputSchema>;

export const AirtelCallbackSchema = z.object({
  transactionId: z.string(),
  status: z.string(),
  externalReference: z.string(),
  amount: z.string(),
  currency: CurrencySchema,
  signature: z.string(),
});
export type AirtelCallback = z.infer<typeof AirtelCallbackSchema>;

// ---- PesaLink (ISO 20022 instant interbank) ----
export const PesaLinkTransferInputSchema = z.object({
  senderAccount: z.string(),
  receiverAccount: z.string(),
  receiverBankCode: z.string(),
  amount: z.string().regex(/^\d+$/),
  currency: CurrencySchema.default("KES"),
  narration: z.string().optional(),
  idempotencyKey: z.string().min(1),
});
export type PesaLinkTransferInput = z.infer<typeof PesaLinkTransferInputSchema>;

export const PesaLinkCallbackSchema = z.object({
  transactionReference: z.string(),
  status: z.string(),
  amount: z.string(),
  currency: CurrencySchema,
  timestamp: z.string().datetime(),
});
export type PesaLinkCallback = z.infer<typeof PesaLinkCallbackSchema>;

// ---- EMVCo QR ----
export const QrTypeSchema = z.enum(["static", "dynamic"]);
export type QrType = z.infer<typeof QrTypeSchema>;

export const GenerateQrInputSchema = z.object({
  merchantId: z.string().uuid(),
  amount: z.string().optional(), // omitted => static QR (customer enters amount)
  currency: CurrencySchema.default("KES"),
  terminalId: z.string().optional(),
  storeId: z.string().optional(),
  callbackUrl: z.string().url().optional(),
  idempotencyKey: z.string().min(1),
  type: QrTypeSchema.default("dynamic"),
});
export type GenerateQrInput = z.infer<typeof GenerateQrInputSchema>;

export const QrPayloadSchema = z.object({
  qrId: z.string(),
  type: QrTypeSchema,
  payload: z.string(), // EMVCo QR string / base64 image
  amount: z.string().optional(),
  currency: CurrencySchema,
  merchantId: z.string().uuid(),
  expiresAt: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
});
export type QrPayload = z.infer<typeof QrPayloadSchema>;

export const QrScanResultSchema = z.object({
  qrId: z.string(),
  merchantId: z.string().uuid(),
  merchantName: z.string(),
  amount: z.string().optional(),
  currency: CurrencySchema,
  type: QrTypeSchema,
});
export type QrScanResult = z.infer<typeof QrScanResultSchema>;

// ---- NFC / HCE ----
export const NfcTokenInputSchema = z.object({
  deviceId: z.string().min(1),
  accountId: z.string().uuid(),
  amount: z.string().optional(),
  currency: CurrencySchema.default("KES"),
  ttlSeconds: z.number().int().positive().default(300),
  idempotencyKey: z.string().min(1),
});
export type NfcTokenInput = z.infer<typeof NfcTokenInputSchema>;

export const NfcTokenSchema = z.object({
  tokenId: z.string(),
  accountId: z.string().uuid(),
  amount: z.string().optional(),
  currency: CurrencySchema,
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});
export type NfcToken = z.infer<typeof NfcTokenSchema>;

// ---- Cross-border (stablecoin / Alipay+ / KES <-> RMB / USD) ----
export const CrossborderQuoteInputSchema = z.object({
  sourceCurrency: CurrencySchema,
  targetCurrency: CurrencySchema,
  sourceAmount: z.string().regex(/^\d+$/),
});
export type CrossborderQuoteInput = z.infer<typeof CrossborderQuoteInputSchema>;

export const CrossborderQuoteSchema = z.object({
  quoteId: z.string(),
  sourceCurrency: CurrencySchema,
  targetCurrency: CurrencySchema,
  sourceAmount: z.string(),
  targetAmount: z.string(),
  rate: z.string(),
  fee: z.string(),
  expiresAt: z.string().datetime(),
});
export type CrossborderQuote = z.infer<typeof CrossborderQuoteSchema>;

export const CrossborderTransferInputSchema = z.object({
  quoteId: z.string(),
  senderAccountId: z.string().uuid(),
  receiverWallet: z.string(),
  idempotencyKey: z.string().min(1),
});
export type CrossborderTransferInput = z.infer<typeof CrossborderTransferInputSchema>;

// ---- Unified payment request / result ----
export const InitiatePaymentInputSchema = z.object({
  rail: PaymentRailSchema,
  direction: PaymentDirectionSchema,
  amount: z.string().regex(/^\d+$/),
  currency: CurrencySchema.default("KES"),
  fromAccountId: z.string().uuid().optional(),
  toAccountId: z.string().uuid().optional(),
  phoneNumber: z.string().optional(),
  description: z.string().min(1),
  idempotencyKey: z.string().min(1),
  metadata: z.record(z.string()).optional(),
});
export type InitiatePaymentInput = z.infer<typeof InitiatePaymentInputSchema>;

export const PaymentResultSchema = z.object({
  paymentId: z.string(),
  rail: PaymentRailSchema,
  status: PaymentStatusSchema,
  externalReference: z.string().optional(),
  amount: z.string(),
  currency: CurrencySchema,
  fee: z.string().optional(),
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime().optional(),
});
export type PaymentResult = z.infer<typeof PaymentResultSchema>;

// Settlement consumer job
export const SettlementJobSchema = z.object({
  jobId: z.string(),
  paymentId: z.string(),
  rail: PaymentRailSchema,
  attempt: z.number().int().positive(),
  maxAttempts: z.number().int().positive(),
  payload: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
});
export type SettlementJob = z.infer<typeof SettlementJobSchema>;

export {
  PaymentRailSchema,
  PaymentDirectionSchema,
  PaymentStatusSchema,
  MpesaStkPushInputSchema,
  MpesaCallbackSchema,
  AirtelCollectInputSchema,
  AirtelDisburseInputSchema,
  PesaLinkTransferInputSchema,
  GenerateQrInputSchema,
  QrPayloadSchema,
  QrScanResultSchema,
  NfcTokenInputSchema,
  NfcTokenSchema,
  CrossborderQuoteInputSchema,
  CrossborderTransferInputSchema,
  InitiatePaymentInputSchema,
  PaymentResultSchema,
  SettlementJobSchema,
};
