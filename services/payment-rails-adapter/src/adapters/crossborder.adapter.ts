// adapters/crossborder.adapter.ts
// KES <-> RMB / USD stablecoin & Alipay+ bridge.

import { logger } from "../logger";

export interface CrossborderConfig {
  apiKey: string;
  baseUrl?: string;
}

export interface CrossborderQuote {
  quoteId: string;
  sourceCurrency: string;
  targetCurrency: string;
  sourceAmount: string;
  targetAmount: string;
  rate: string;
  fee: string;
  expiresAt: string;
}

export class CrossborderAdapter {
  constructor(private readonly config: CrossborderConfig) {}

  async quote(input: {
    sourceCurrency: string;
    targetCurrency: string;
    sourceAmount: string;
  }): Promise<CrossborderQuote> {
    // Dev sandbox: deterministic rate (1 USD = 130 KES, 1 RMB = 18 KES)
    const rates: Record<string, number> = {
      "KES_USD": 1 / 130,
      "USD_KES": 130,
      "KES_RMB": 1 / 18,
      "RMB_KES": 18,
      "KES_USDT": 1 / 130,
      "USDT_KES": 130,
    };
    const key = `${input.sourceCurrency}_${input.targetCurrency}`;
    const rate = rates[key];
    if (!rate) throw new Error(`unsupported currency pair: ${key}`);

    const sourceAmount = Number(input.sourceAmount);
    const targetAmount = sourceAmount * rate;
    const fee = sourceAmount * 0.005; // 0.5% cross-border fee

    return {
      quoteId: "cb_" + crypto.randomUUID?.().replace(/-/g, "") ?? Math.random().toString(36),
      sourceCurrency: input.sourceCurrency,
      targetCurrency: input.targetCurrency,
      sourceAmount: input.sourceAmount,
      targetAmount: targetAmount.toFixed(2),
      rate: rate.toString(),
      fee: fee.toFixed(2),
      expiresAt: new Date(Date.now() + 300 * 1000).toISOString(),
    };
  }

  async transfer(input: {
    quoteId: string;
    senderAccountId: string;
    receiverWallet: string;
  }): Promise<{ transferId: string; status: string }> {
    logger.info({ quoteId: input.quoteId }, "crossborder transfer initiated (sandbox)");
    return {
      transferId: "cbtrf_" + crypto.randomUUID?.().replace(/-/g, "") ?? Math.random().toString(36),
      status: "pending",
    };
  }
}

export { CrossborderAdapter };
