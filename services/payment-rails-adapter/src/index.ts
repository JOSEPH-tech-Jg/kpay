// index.ts
// Unified rail abstraction entry point.

import { DarajaAdapter } from "./adapters/daraja.adapter";
import { AirtelAdapter } from "./adapters/airtel.adapter";
import { PesaLinkAdapter } from "./adapters/pesalink.adapter";
import { QrEmvcoAdapter } from "./adapters/qr-emvco.adapter";
import { CrossborderAdapter } from "./adapters/crossborder.adapter";
import SettlementConsumer from "./queue/settlement.consumer";
import DeadLetterHandler from "./queue/dead-letter.handler";
import { logger } from "./logger";

const mpesa = new DarajaAdapter({
  consumerKey: process.env.MPESA_CONSUMER_KEY ?? "",
  consumerSecret: process.env.MPESA_CONSUMER_SECRET ?? "",
  passkey: process.env.MPESA_PASSKEY ?? "",
  shortcode: process.env.MPESA_SHORTCODE ?? "",
  environment: (process.env.MPESA_ENVIRONMENT ?? "sandbox") as "sandbox" | "production",
  callbackUrl: process.env.MPESA_CALLBACK_URL ?? "",
});

const airtel = new AirtelAdapter({
  baseUrl: process.env.AIRTEL_BASE_URL ?? "https://openapi.airtel.africa",
  clientId: process.env.AIRTEL_CLIENT_ID ?? "",
  clientSecret: process.env.AIRTEL_CLIENT_SECRET ?? "",
  callbackUrl: process.env.AIRTEL_CALLBACK_URL ?? "",
});

const pesalink = new PesaLinkAdapter({
  baseUrl: process.env.PESALINK_BASE_URL ?? "https://api.pesalink.co.ke",
  clientId: process.env.PESALINK_CLIENT_ID ?? "",
  clientSecret: process.env.PESALINK_CLIENT_SECRET ?? "",
});

const qr = new QrEmvcoAdapter({
  merchantId: "demo_merchant",
  merchantName: "KPay Demo",
  merchantCity: "Nairobi",
  countryCode: "KE",
  currencyCode: "KES",
  secretKey: process.env.QR_SECRET_KEY ?? "dev-qr-secret",
});

const crossborder = new CrossborderAdapter({
  apiKey: process.env.CROSSBORDER_API_KEY ?? "",
});

const PORT = Number(process.env.PORT ?? 4002);

async function main() {
  logger.info({ port: PORT }, "payment-rails-adapter starting");
  logger.info({ mpesaEnv: mpesa["config"]?.environment ?? "unknown" }, "rails adapters initialized");

  if (process.env.RUN_ONCE === "true") {
    process.exit(0);
  }
}

main().catch((err) => {
  logger.error(err, "payment-rails-adapter failed to start");
  process.exit(1);
});

export {
  logger,
  mpesa,
  airtel,
  pesalink,
  qr,
  crossborder,
  SettlementConsumer,
  DeadLetterHandler,
  DarajaAdapter,
  AirtelAdapter,
  PesaLinkAdapter,
  QrEmvcoAdapter,
  CrossborderAdapter,
};
