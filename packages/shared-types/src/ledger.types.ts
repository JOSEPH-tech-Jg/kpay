// ledger.types.ts
// End-to-end TypeScript contracts for the immutable double-entry ledger.

import { z } from "zod";

export const CurrencySchema = z.enum(["KES", "USD", "RMB", "USDT", "USDC"]);
export type Currency = z.infer<typeof CurrencySchema>;

export const AccountTypeSchema = z.enum([
  "wallet",
  "merchant_till",
  "paybill",
  "escrow",
  "settlement",
  "fee",
  "float",
  "tax",
]);
export type AccountType = z.infer<typeof AccountTypeSchema>;

export const AccountStatusSchema = z.enum(["active", "suspended", "closed", "kyc_pending"]);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const AccountSchema = z.object({
  id: z.string().uuid(),
  customerId: z.string().uuid(),
  type: AccountTypeSchema,
  currency: CurrencySchema,
  balance: z.string(), // minor units as string to avoid float issues
  reservedBalance: z.string(),
  status: AccountStatusSchema,
  kycLevel: z.enum(["none", "basic", "full"]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Account = z.infer<typeof AccountSchema>;

export const PostingDirectionSchema = z.enum(["debit", "credit"]);
export type PostingDirection = z.infer<typeof PostingDirectionSchema>;

export const PostingSchema = z.object({
  id: z.string().uuid(),
  journalEntryId: z.string().uuid(),
  accountId: z.string().uuid(),
  direction: PostingDirectionSchema,
  amount: z.string(), // minor units
  currency: CurrencySchema,
  reference: z.string().optional(),
  createdAt: z.string().datetime(),
});
export type Posting = z.infer<typeof PostingSchema>;

export const JournalEntryStatusSchema = z.enum(["pending", "posted", "failed", "reversed"]);
export type JournalEntryStatus = z.infer<typeof JournalEntryStatusSchema>;

export const JournalEntrySchema = z.object({
  id: z.string().uuid(),
  reference: z.string(), // unique business reference (idempotency key)
  description: z.string(),
  status: JournalEntryStatusSchema,
  currency: CurrencySchema,
  totalAmount: z.string(), // minor units
  postings: z.array(PostingSchema),
  createdAt: z.string().datetime(),
  postedAt: z.string().datetime().optional(),
  reversedAt: z.string().datetime().optional(),
  reversalReason: z.string().optional(),
  metadata: z.record(z.string()).optional(),
});
export type JournalEntry = z.infer<typeof JournalEntrySchema>;

export const HoldStatusSchema = z.enum(["active", "released", "forfeited", "expired"]);
export type HoldStatus = z.infer<typeof HoldStatusSchema>;

export const HoldSchema = z.object({
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  journalEntryId: z.string().uuid(),
  amount: z.string(),
  currency: CurrencySchema,
  status: HoldStatusSchema,
  reason: z.string(),
  expiresAt: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
});
export type Hold = z.infer<typeof HoldSchema>;

export const AuditLogSchema = z.object({
  id: z.string().uuid(),
  actorId: z.string().uuid().optional(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  metadata: z.record(z.string()).optional(),
  createdAt: z.string().datetime(),
});
export type AuditLog = z.infer<typeof AuditLogSchema>;

// Double-entry posting input (validated by the ledger service)
export const PostJournalEntryInputSchema = z.object({
  reference: z.string().min(1),
  description: z.string().min(1),
  currency: CurrencySchema,
  postings: z
    .array(
      z.object({
        accountId: z.string().uuid(),
        direction: PostingDirectionSchema,
        amount: z.string().regex(/^\d+$/, "amount must be positive minor units"),
        reference: z.string().optional(),
      }),
    )
    .min(2, "double-entry requires at least 2 postings"),
  idempotencyKey: z.string().min(1),
  metadata: z.record(z.string()).optional(),
});
export type PostJournalEntryInput = z.infer<typeof PostJournalEntryInputSchema>;

export const BalanceQuerySchema = z.object({
  accountId: z.string().uuid(),
  currency: CurrencySchema.optional(),
});
export type BalanceQuery = z.infer<typeof BalanceQuerySchema>;

export const StatementQuerySchema = z.object({
  accountId: z.string().uuid(),
  currency: CurrencySchema.optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.number().int().positive().max(1000).default(50),
  offset: z.number().int().nonnegative().default(0),
});
export type StatementQuery = z.infer<typeof StatementQuerySchema>;

export const TransferInputSchema = z.object({
  fromAccountId: z.string().uuid(),
  toAccountId: z.string().uuid(),
  amount: z.string().regex(/^\d+$/),
  currency: CurrencySchema,
  description: z.string(),
  idempotencyKey: z.string().min(1),
  metadata: z.record(z.string()).optional(),
});
export type TransferInput = z.infer<typeof TransferInputSchema>;

export const FeeBreakdownSchema = z.object({
  subtotal: z.string(),
  fee: z.string(),
  exciseDuty: z.string(),
  total: z.string(),
  currency: CurrencySchema,
});
export type FeeBreakdown = z.infer<typeof FeeBreakdownSchema>;

export const ReconciliationResultSchema = z.object({
  accountId: z.string().uuid(),
  expectedBalance: z.string(),
  actualBalance: z.string(),
  variance: z.string(),
  matched: z.boolean(),
  discrepancies: z.array(z.string()),
});
export type ReconciliationResult = z.infer<typeof ReconciliationResultSchema>;

export {
  AccountSchema,
  JournalEntrySchema,
  PostingSchema,
  HoldSchema,
  AuditLogSchema,
  TransferInputSchema,
  PostJournalEntryInputSchema,
  BalanceQuerySchema,
  StatementQuerySchema,
  FeeBreakdownSchema,
  ReconciliationResultSchema,
};
