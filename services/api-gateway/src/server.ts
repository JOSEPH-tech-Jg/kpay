// server.ts
// API Gateway entry point: Express server mounting auth, rate-limiting,
// telecom IP whitelisting, checkout/wallet/merchant/miniapp routes & webhooks.

import express from "express";
import pino from "pino";
import checkoutRoutes from "./routes/v1/checkout.routes";
import walletRoutes from "./routes/v1/wallet.routes";
import merchantRoutes from "./routes/v1/merchant.routes";
import miniappsRoutes from "./routes/v1/miniapps.routes";
import mpesaWebhook from "./routes/webhooks/mpesa.webhook";
import airtelWebhook from "./routes/webhooks/airtel.webhook";
import pesalinkWebhook from "./routes/webhooks/pesalink.webhook";
import { rateLimiter } from "./middleware/rate-limiter";

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
const app = express();
const PORT = Number(process.env.PORT ?? 8080);

app.use(express.json({ limit: "1mb" }));
app.use(rateLimiter({ maxRequests: 1000, windowSeconds: 60 }));

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "api-gateway", time: new Date().toISOString() });
});

// Versioned API routes
app.use("/v1/checkout", checkoutRoutes);
app.use("/v1/wallet", walletRoutes);
app.use("/v1/merchant", merchantRoutes);
app.use("/v1/miniapps", miniappsRoutes);

// Webhook ingress (telecom callbacks)
app.use("/webhooks/mpesa", mpesaWebhook);
app.use("/webhooks/airtel", airtelWebhook);
app.use("/webhooks/pesalink", pesalinkWebhook);

// 404
app.use((_req, res) => {
  res.status(404).json({ error: "not_found", message: "route not found" });
});

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(err);
  const status = err.status ?? 500;
  res.status(status).json({
    error: err.error ?? "internal_error",
    message: err.message ?? "internal server error",
  });
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, "api-gateway listening");
});

export default app;
