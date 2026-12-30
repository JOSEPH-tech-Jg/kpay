// adapters/daraja.adapter.ts
// Safaricom M-Pesa Daraja: OAuth cache, STK Push, B2B, C2B, Ratiba.

import axios from "axios";
import { logger } from "../logger";

export interface DarajaConfig {
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  shortcode: string;
  environment: "sandbox" | "production";
  callbackUrl: string;
}

const SANDBOX_BASE = "https://sandbox.safaricom.co.ke";
const PROD_BASE = "https://api.safaricom.co.ke";

export class DarajaAdapter {
  private token: string | null = null;
  private tokenExpiry = 0;

  constructor(private readonly config: DarajaConfig) {}

  get baseUrl(): string {
    return this.config.environment === "production" ? PROD_BASE : SANDBOX_BASE;
  }

  private auth(): string {
    return Buffer.from(`${this.config.consumerKey}:${this.config.consumerSecret}`).toString("base64");
  }

  async getAccessToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExpiry - 60000) return this.token;
    try {
      const resp = await axios.get(`${this.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: { Authorization: `Basic ${this.auth()}` },
      });
      this.token = resp.data.access_token;
      this.tokenExpiry = Date.now() + (resp.data.expires_in ?? 3500) * 1000;
      return this.token;
    } catch (err) {
      logger.error(err, "daraja oauth token failed");
      throw new Error("failed to obtain daraja access token");
    }
  }

  async stkPush(input: {
    phoneNumber: string;
    amount: string;
    accountReference: string;
    transactionDesc: string;
    callbackUrl?: string;
  }): Promise<{
    checkoutRequestId: string;
    merchantRequestId: string;
    responseCode: string;
    responseDescription: string;
    customerMessage: string;
  }> {
    const token = await this.getAccessToken();
    const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..*/, "");
    const password = Buffer.from(
      this.config.shortcode + this.config.passkey + timestamp,
    ).toString("base64");

    const payload = {
      BusinessShortCode: this.config.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: input.amount,
      PartyA: input.phoneNumber,
      PartyB: this.config.shortcode,
      PhoneNumber: input.phoneNumber,
      CallBackURL: input.callbackUrl ?? this.config.callbackUrl,
      AccountReference: input.accountReference,
      TransactionDesc: input.transactionDesc,
    };

    try {
      const resp = await axios.post(`${this.baseUrl}/mpesa/stkpush/v1/processrequest`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return {
        checkoutRequestId: resp.data.CheckoutRequestID,
        merchantRequestId: resp.data.MerchantRequestID,
        responseCode: resp.data.ResponseCode,
        responseDescription: resp.data.ResponseDescription,
        customerMessage: resp.data.CustomerMessage,
      };
    } catch (err) {
      logger.error(err, "daraja stk push failed");
      throw new Error("stk push initiation failed");
    }
  }

  async b2b({ ... }: any): Promise<any> {
    throw new Error("b2b not implemented in sandbox stub");
  }

  async c2bRegister(): Promise<any> {
    throw new Error("c2b register not implemented in sandbox stub");
  }
}

export { DarajaAdapter };
