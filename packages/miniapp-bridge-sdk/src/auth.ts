// auth.ts
// Scoped OAuth user profile & phone consent for Mini-Apps.

import type { MiniAppScope, MiniAppPermissionRequest, MiniAppPermissionGrant } from "@kpay/shared-types";

export interface UserProfile {
  userId: string;
  phoneNumber: string;
  fullName?: string;
  kycLevel: string;
}

/**
 * Requests scoped permissions from the host before a Mini-App can access
 * user profile, phone, balance, or initiate payments.
 */
export class MiniAppAuth {
  constructor(private readonly bridge: import("./bridge").KPayMiniAppBridge) {}

  async requestScopes(scopes: MiniAppScope[]): Promise<MiniAppPermissionGrant> {
    const request: MiniAppPermissionRequest = {
      appId: "", // filled by host at registration
      scopes,
      userId: "",
    };
    const grant = await this.bridge.call<MiniAppPermissionGrant>("profile.get", {
      scopes,
    } as never);
    return grant;
  }

  async getProfile(): Promise<UserProfile> {
    const profile = await this.bridge.call<UserProfile>("profile.get");
    return profile;
  }

  async getPhone(): Promise<string> {
    const phone = await this.bridge.call<string>("phone.get");
    return phone;
  }

  async getBalance(): Promise<{ amount: string; currency: string }> {
    return this.bridge.call<{ amount: string; currency: string }>("balance.get");
  }
}
