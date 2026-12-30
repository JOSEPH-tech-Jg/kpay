// adapters/pesalink.adapter.ts
// PesaLink instant interbank clearing (ISO 20022) — bank-to-wallet & wallet-to-bank.

import axios from "axios";
import { logger } from "../logger";

export interface PesaLinkConfig {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
}

export class PesaLinkAdapter {
  constructor(private readonly config: PesaLinkConfig) {}

  async transfer(input: {
    senderAccount: string;
    receiverAccount: string;
    receiverBankCode: string;
    amount: string;
    currency?: string;
    narration?: string;
  }): Promise<{ reference: string; status: string }> {
    try {
      const resp = await axios.post(
        `${this.config.baseUrl}/v1/payments/transfer`,
        {
          senderAccount: input.senderAccount,
          receiverAccount: input.receiverAccount,
          receiverBankCode: input.receiverBankCode,
          amount: input.amount,
          currency: input.currency ?? "KES",
          narration: input.narration,
        },
        {
          auth: { username: this.config.clientId, password: this.config.clientSecret },
          headers: { "Content-Type": "application/json" },
        },
      );
      return {
        reference: resp.data.reference ?? resp.data.transactionReference,
        status: resp.data.status ?? "pending",
      };
    } catch (err) {
      logger.error(err, "pesalink transfer failed");
      throw new Error("pesalink transfer failed");
    }
  }
}

export { PesaLinkAdapter };
