// index.ts
// Ledger engine entry point (service bootstrap + exports).

import { logger } from "./logger";
import { postJournalEntry, getBalance, prisma } from "./core/double-entry.service";
import { reserveFunds, settleHold, releaseHold } from "./core/escrow-hold.service";
import { calculateFee, calculateFeeForTransfer } from "./core/fee-engine.service";
import { reconcileAccount, reconcileAll } from "./core/reconciliation.worker";

const PORT = Number(process.env.PORT ?? 4001);

async function main() {
  logger.info({ port: PORT }, "ledger-engine starting");

  // Example: run reconciliation on startup (in production this is a cron job)
  if (process.env.RECONCILE_ON_START === "true") {
    try {
      await reconcileAll();
    } catch (err) {
      logger.error(err, "startup reconciliation failed");
    }
  }

  if (process.env.RUN_ONCE === "true") {
    logger.info("run-once mode: exiting");
    process.exit(0);
  }
}

main().catch((err) => {
  logger.error(err, "ledger-engine failed to start");
  process.exit(1);
});

export {
  logger,
  prisma,
  postJournalEntry,
  getBalance,
  reserveFunds,
  settleHold,
  releaseHold,
  calculateFee,
  calculateFeeForTransfer,
  reconcileAccount,
  reconcileAll,
};
