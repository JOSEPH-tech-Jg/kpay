// index.ts
// Risk & compliance entry point.

import { iprsVerify, IprsVerifyService } from "./kyc/iprs-verify.service";
import { velocityEngine, VelocityEngine } from "./fraud/velocity-engine";
import { etimsReceipt, ETIMSReceiptService } from "./tax/etims-receipt.service";
import { logger } from "./logger";

const PORT = Number(process.env.PORT ?? 4003);

async function main() {
  logger.info({ port: PORT }, "risk-compliance-service starting");
  if (process.env.RUN_ONCE === "true") {
    process.exit(0);
  }
}

main().catch((err) => {
  logger.error(err, "risk-compliance-service failed to start");
  process.exit(1);
});

export {
  logger,
  iprsVerify,
  velocityEngine,
  etimsReceipt,
  IprsVerifyService,
  VelocityEngine,
  ETIMSReceiptService,
};
