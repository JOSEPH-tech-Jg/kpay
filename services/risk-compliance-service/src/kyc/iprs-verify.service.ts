// kyc/iprs-verify.service.ts
// National ID / KRA PIN verification pipeline via IPRS.

import axios from "axios";
import { logger } from "../logger";

export interface IPRSVerifyInput {
  nationalId: string;
  krapin?: string;
  fullName?: string;
  dateOfBirth?: string;
}

export interface IPRSVerifyResult {
  verified: boolean;
  nationalId: string;
  krapin?: string;
  nameMatch?: boolean;
  score: number;
  reason: string;
}

export class IprsVerifyService {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(baseUrl?: string, apiKey?: string) {
    this.baseUrl = baseUrl ?? process.env.IPRS_BASE_URL ?? "https://api.iprs.go.ke";
    this.apiKey = apiKey ?? process.env.IPRS_API_KEY ?? "";
  }

  async verify(input: IPRSVerifyInput): Promise<IPRSVerifyResult> {
    try {
      const resp = await axios.post(
        `${this.baseUrl}/verify/identity`,
        {
          nationalId: input.nationalId,
          krapin: input.krapin,
          fullName: input.fullName,
          dateOfBirth: input.dateOfBirth,
        },
        {
          headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
          timeout: 10000,
        },
      );

      const data = resp.data;
      const verified = Boolean(data.verified ?? data.success);
      return {
        verified,
        nationalId: input.nationalId,
        krapin: input.krapin,
        nameMatch: data.nameMatch,
        score: verified ? 95 : 30,
        reason: data.reason ?? (verified ? "identity verified" : "identity verification failed"),
      };
    } catch (err) {
      logger.error(err, "IPRS verification failed");
      return {
        verified: false,
        nationalId: input.nationalId,
        score: 0,
        reason: "iprs_service_unavailable",
      };
    }
  }
}

export const iprsVerify = new IprsVerifyService();
