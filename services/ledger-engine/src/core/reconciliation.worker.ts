// core/reconciliation.worker.ts
// Automated nightly/hourly trust-account matching.

import { prisma } from "./double-entry.service";
import { logger } from "../logger";

export interface ReconciliationResult {
  accountId: string;
  expectedBalance: string;
  actualBalance: string;
  variance: string;
  matched: boolean;
  discrepancies: string[];
}

/**
 * Reconciles an account's ledger balance against its postings sum.
 * Under correct double-entry operation these must always match.
 */
export async function reconcileAccount(accountId: string): Promise<ReconciliationResult> {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) throw new Error(`account not found: ${accountId}`);

  const postings = await prisma.posting.findMany({ where: { accountId } });
  let expected = BigInt(account.balance);

  let computed = 0n;
  for (const p of postings) {
    computed += p.direction === "debit" ? BigInt(p.amount) : -BigInt(p.amount);
  }

  const variance = expected - computed;
  const matched = variance === 0n;

  const discrepancies: string[] = [];
  if (!matched) {
    discrepancies.push(`ledger balance ${account.balance} != postings sum ${computed.toString()} (variance ${variance})`);
  }

  const result: ReconciliationResult = {
    accountId,
    expectedBalance: account.balance,
    actualBalance: computed.toString(),
    variance: variance.toString(),
    matched,
    discrepancies,
  };

  if (!matched) {
    logger.warn({ accountId, variance: variance.toString() }, "reconciliation mismatch detected");
  } else {
    logger.info({ accountId }, "reconciliation matched");
  }

  return result;
}

/**
 * Reconcile all accounts (used by the scheduled worker).
 */
export async function reconcileAll(): Promise<ReconciliationResult[]> {
  const accounts = await prisma.account.findMany();
  const results: ReconciliationResult[] = [];
  for (const account of accounts) {
    results.push(await reconcileAccount(account.id));
  }
  const failures = results.filter((r) => !r.matched).length;
  logger.info({ total: accounts.length, failures }, "reconciliation sweep complete");
  return results;
}

export default { reconcileAccount, reconcileAll };
