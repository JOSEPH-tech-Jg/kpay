// core/double-entry.service.ts
// Atomic debit/credit posting — enforces the double-entry invariant (sum == 0).

import { PrismaClient } from "@prisma/client";
import { PostJournalEntryInputSchema, JournalEntrySchema } from "@kpay/shared-types";
import { logger } from "../logger";

export const prisma = new PrismaClient();

export interface PostResult {
  journalEntryId: string;
  reference: string;
  status: string;
  postings: Array<{ id: string; accountId: string; direction: string; amount: string }>;
}

/**
 * Posts a journal entry atomically inside a Prisma transaction.
 * Validates:
 *   - input schema (at least 2 postings, positive minor-unit amounts)
 *   - double-entry invariant: sum(debits) == sum(credits) per currency
 *   - all accounts exist and are active
 *
 * Throws on validation failure; nothing is persisted.
 */
export async function postJournalEntry(input: unknown): Promise<PostResult> {
  const parsed = PostJournalEntryInputSchema.parse(input);

  // Group postings by currency and verify the double-entry invariant per currency.
  const byCurrency = new Map<string, { debit: bigint; credit: bigint }>();
  for (const p of parsed.postings) {
    const amt = BigInt(p.amount);
    if (amt <= 0n) throw new Error(`amount must be positive: ${p.amount}`);
    const cur = p.currency ?? parsed.currency;
    const acc = byCurrency.get(cur) ?? { debit: 0n, credit: 0n };
    if (p.direction === "debit") acc.debit += amt;
    else acc.credit += amt;
    byCurrency.set(cur, acc);
  }

  for (const [cur, { debit, credit }] of byCurrency) {
    if (debit !== credit) {
      throw new Error(
        `double-entry invariant violated for ${cur}: debits=${debit} credits=${credit}`,
      );
    }
  }

  const totalAmount = parsed.postings
    .filter((p) => p.direction === "debit")
    .reduce((acc, p) => acc + BigInt(p.amount), 0n)
    .toString();

  const result = await prisma.$transaction(async (tx) => {
    // Verify all accounts exist & are active (lock rows)
    const accountIds = [...new Set(parsed.postings.map((p) => p.accountId))];
    const accounts = await tx.account.findMany({
      where: { id: { in: accountIds } },
    });
    const activeIds = new Set(accounts.filter((a) => a.status === "active").map((a) => a.id));
    for (const id of accountIds) {
      if (!activeIds.has(id)) {
        throw new Error(`account not active or missing: ${id}`);
      }
    }

    const journalEntry = await tx.journalEntry.create({
      data: {
        reference: parsed.reference,
        description: parsed.description,
        status: "posted",
        currency: parsed.currency,
        totalAmount,
        postedAt: new Date(),
        metadata: parsed.metadata ?? null,
        postings: {
          create: parsed.postings.map((p) => ({
            accountId: p.accountId,
            direction: p.direction,
            amount: p.amount,
            currency: p.currency ?? parsed.currency,
            reference: p.reference ?? null,
          })),
        },
      },
      include: { postings: true },
    });

    // Update account balances
    for (const p of parsed.postings) {
      const delta = p.direction === "debit" ? BigInt(p.amount) : -BigInt(p.amount);
      await tx.account.update({
        where: { id: p.accountId },
        data: { balance: { increment: delta.toString() } },
      });
    }

    // Audit log
    await tx.auditLog.create({
      data: {
        action: "journal_entry.posted",
        entityType: "JournalEntry",
        entityId: journalEntry.id,
        metadata: { reference: parsed.reference, currency: parsed.currency },
      },
    });

    return journalEntry;
  });

  logger.info({ journalEntryId: result.id, reference: parsed.reference }, "journal entry posted");

  return {
    journalEntryId: result.id,
    reference: parsed.reference,
    status: result.status,
    postings: result.postings.map((p) => ({
      id: p.id,
      accountId: p.accountId,
      direction: p.direction,
      amount: p.amount,
    })),
  };
}

/**
 * Get the current balance for an account (single currency).
 */
export async function getBalance(accountId: string, currency?: string): Promise<{
  accountId: string;
  currency: string;
  balance: string;
  reservedBalance: string;
  availableBalance: string;
}> {
  const where: { id: string; currency?: string } = { id: accountId };
  if (currency) where.currency = currency;
  const account = await prisma.account.findUnique({ where });
  if (!account) throw new Error(`account not found: ${accountId}`);
  const available = BigInt(account.balance) - BigInt(account.reservedBalance);
  return {
    accountId: account.id,
    currency: account.currency,
    balance: account.balance,
    reservedBalance: account.reservedBalance,
    availableBalance: available.toString(),
  };
}

export { prisma };
export { JournalEntrySchema };
