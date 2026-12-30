// core/escrow-hold.service.ts
// Two-phase commit: reserve funds -> settle/release.

import { prisma } from "./double-entry.service";
import { logger } from "../logger";

export interface HoldResult {
  holdId: string;
  accountId: string;
  amount: string;
  currency: string;
  status: string;
}

/**
 * Phase 1: Reserve funds on an account by increasing reservedBalance
 * and creating an active Hold. Does not move balance out of the account yet.
 */
export async function reserveFunds(input: {
  accountId: string;
  amount: string;
  currency: string;
  reason: string;
  expiresInSeconds?: number;
}): Promise<HoldResult> {
  const amount = BigInt(input.amount);
  if (amount <= 0n) throw new Error("amount must be positive");

  const account = await prisma.account.findUnique({ where: { id: input.accountId } });
  if (!account) throw new Error(`account not found: ${input.accountId}`);
  if (account.status !== "active") throw new Error(`account not active: ${input.accountId}`);

  const available = BigInt(account.balance) - BigInt(account.reservedBalance);
  if (available < amount) {
    throw new Error(`insufficient available funds: available=${available} requested=${amount}`);
  }

  const expiresAt = input.expiresInSeconds
    ? new Date(Date.now() + input.expiresInSeconds * 1000)
    : null;

  const result = await prisma.$transaction(async (tx) => {
    await tx.account.update({
      where: { id: input.accountId },
      data: { reservedBalance: { increment: amount.toString() } },
    });

    const hold = await tx.hold.create({
      data: {
        accountId: input.accountId,
        amount: input.amount,
        currency: input.currency,
        status: "active",
        reason: input.reason,
        expiresAt,
      },
    });

    await tx.auditLog.create({
      data: {
        action: "hold.reserved",
        entityType: "Hold",
        entityId: hold.id,
        metadata: { accountId: input.accountId, amount: input.amount, reason: input.reason },
      },
    });

    return hold;
  });

  logger.info({ holdId: result.id, accountId: input.accountId }, "hold reserved");
  return {
    holdId: result.id,
    accountId: input.accountId,
    amount: input.amount,
    currency: input.currency,
    status: result.status,
  };
}

/**
 * Phase 2a: Settle — convert the hold into a posted journal entry (debit held
 * account, credit destination) and release the hold.
 */
export async function settleHold(input: {
  holdId: string;
  destinationAccountId: string;
  reference: string;
  description: string;
}): Promise<{ holdId: string; journalEntryId: string }> {
  const hold = await prisma.hold.findUnique({ where: { id: input.holdId } });
  if (!hold) throw new Error(`hold not found: ${input.holdId}`);
  if (hold.status !== "active") throw new Error(`hold not active: ${hold.status}`);

  const { postJournalEntry } = await import("./double-entry.service");

  await prisma.$transaction(async (tx) => {
    await postJournalEntryTx(tx, {
      reference: input.reference,
      description: input.description,
      currency: hold.currency,
      postings: [
        { accountId: hold.accountId, direction: "debit", amount: hold.amount },
        { accountId: input.destinationAccountId, direction: "credit", amount: hold.amount },
      ],
      idempotencyKey: `settle-${input.holdId}`,
    });

    await tx.hold.update({
      where: { id: input.holdId },
      data: { status: "released" },
    });

    await tx.account.update({
      where: { id: hold.accountId },
      data: { reservedBalance: { decrement: BigInt(hold.amount).toString() } },
    });

    await tx.auditLog.create({
      data: {
        action: "hold.settled",
        entityType: "Hold",
        entityId: input.holdId,
        metadata: { destinationAccountId: input.destinationAccountId, amount: hold.amount },
      },
    });
  });

  return { holdId: input.holdId, journalEntryId: "" };
}

/**
 * Phase 2b: Release — return reserved funds to available balance, void the hold.
 */
export async function releaseHold(input: { holdId: string; reason?: string }): Promise<{ holdId: string; status: string }> {
  const hold = await prisma.hold.findUnique({ where: { id: input.holdId } });
  if (!hold) throw new Error(`hold not found: ${input.holdId}`);
  if (hold.status !== "active") throw new Error(`hold not active: ${hold.status}`);

  await prisma.$transaction(async (tx) => {
    await tx.hold.update({
      where: { id: input.holdId },
      data: { status: "released" },
    });
    await tx.account.update({
      where: { id: hold.accountId },
      data: { reservedBalance: { decrement: BigInt(hold.amount).toString() } },
    });
    await tx.auditLog.create({
      data: {
        action: "hold.released",
        entityType: "Hold",
        entityId: input.holdId,
        metadata: { reason: input.reason ?? "user_cancelled", amount: hold.amount },
      },
    });
  });

  return { holdId: input.holdId, status: "released" };
}

async function postJournalEntryTx(tx: any, input: any) {
  // Inline transactional posting to avoid nested $transaction calls
  const total = input.postings
    .filter((p: any) => p.direction === "debit")
    .reduce((acc: bigint, p: any) => acc + BigInt(p.amount), 0n).toString();

  const je = await tx.journalEntry.create({
    data: {
      reference: input.reference,
      description: input.description,
      status: "posted",
      currency: input.currency,
      totalAmount: total,
      postedAt: new Date(),
      metadata: null,
      postings: {
        create: input.postings.map((p: any) => ({
          accountId: p.accountId,
          direction: p.direction,
          amount: p.amount,
          currency: p.currency ?? input.currency,
          reference: null,
        })),
      },
    },
  });

  for (const p of input.postings) {
    const delta = p.direction === "debit" ? BigInt(p.amount) : -BigInt(p.amount);
    await tx.account.update({
      where: { id: p.accountId },
      data: { balance: { increment: delta.toString() } },
    });
  }

  return je;
}
