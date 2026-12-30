// adapters/airtel.adapter.ts
// Airtel Money collection & disbursement.

import axios from "axios";
import { logger } from "../logger";

export interface AirtelConfig {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

export class AirtelAdapter {
  private token: string | null = null;
  private tokenExpiry = 0;

  constructor(private readonly config: AirtelConfig) {}

  async getAccessToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExpiry - 60000) return this.token;
    try {
      const resp = await axios.post(
        `${this.config.baseUrl}/auth/oauth2/token`,
        { grant_type: "client_credentials" },
        {
          auth: { username: this.config.clientId, password: this.config.clientSecret },
          headers: { "Content-Type": "application/json" },
        },
      );
      this.token = resp.data.access_token;
      this.tokenExpiry = Date.now() + (resp.data.expires_in ?? 3600) * 1000;
      return this.token;
    } catch (err) {
      logger.error(err, "airtel oauth token failed");
      throw new Error("failed to obtain airtel access token");
    }
  }

  async collect(input: {
    customerPhone: string;
    amount: string;
    country: string;
    currency: string;
    externalReference: string;
    callbackUrl?: string;
  }): Promise<{ transactionId: string; status: string }> {
    const token = await this.getAccessToken();
    try {
      const resp = await axios.post(
        `${this.config.baseUrl}/merchant/v1/payments/`,
        {
          customer: { msisdn: input.customerPhone },
          amount: input.amount,
          currency: input.currency,
          country: input.country,
          externalReference: input.externalReference,
          callbackUrl: input.callbackUrl ?? this.config.callbackUrl,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return {
        transactionId: resp.data.transactionId ?? resp.data.id,
        status: resp.data.status ?? "pending",
      };
    } catch (err) {
      logger.error(err, "airtel collect failed");
      throw new Error("airtel collection failed");
    }
  }

  async disburse(input: {
    customerPhone: string;
    amount: string;
    country: string;
    currency: string;
    externalReference: string;
    narration?: string;
  }): Promise<{ transactionId: string; status: string }> {
    const token = await this.getAccessToken();
    try {
      const resp = await axios.post(
        `${this.config.baseUrl}/merchant/v1/payments/disbursement`,
        {
          customer: { msisdn: input.customerPhone },
          amount: input.amount,
          currency: input.currency,
          country: input.country,
          externalReference: input.externalReference,
          narration: input.narration,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return {
        transactionId: resp.data.transactionId ?? resp.data.id,
        status: resp.data.status ?? "pending",
      };
    } catch (err) {
      logger.error(err, "airtel disburse failed");
      throw new Error("airtel disbursement failed");
    }
  }
}

export { AirtelAdapter };
