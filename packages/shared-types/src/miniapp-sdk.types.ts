// miniapp-sdk.types.ts
// Host-to-MiniApp bridge RPC definitions.

import { z } from "zod";

export const MiniAppScopeSchema = z.enum([
  "profile:read",
  "phone:read",
  "balance:read",
  "payments:write",
  "transactions:read",
]);
export type MiniAppScope = z.infer<typeof MiniAppScopeSchema>;

export const MiniAppManifestSchema = z.object({
  appId: z.string(),
  name: z.string(),
  version: z.string(),
  description: z.string().optional(),
  author: z.string(),
  homepageUrl: z.string().url().optional(),
  entryUrl: z.string().url(),
  scopes: z.array(MiniAppScopeSchema).default([]),
  webhookUrl: z.string().url().optional(),
  permissions: z.record(z.boolean()).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MiniAppManifest = z.infer<typeof MiniAppManifestSchema>;

export const MiniAppRegistrationInputSchema = z.object({
  name: z.string().min(1).max(100),
  version: z.string().min(1).max(20),
  description: z.string().optional().max(500),
  author: z.string().min(1).max(100),
  entryUrl: z.string().url(),
  scopes: z.array(MiniAppScopeSchema).default([]),
  webhookUrl: z.string().url().optional(),
});
export type MiniAppRegistrationInput = z.infer<typeof MiniAppRegistrationInputSchema>;

export const MiniAppStatusSchema = z.enum(["pending", "approved", "rejected", "suspended"]);
export type MiniAppStatus = z.infer<typeof MiniAppStatusSchema>;

export const MiniAppSchema = z.object({
  appId: z.string(),
  manifest: MiniAppManifestSchema,
  status: MiniAppStatusSchema,
  merchantId: z.string().uuid().optional(),
  installedBy: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MiniApp = z.infer<typeof MiniAppSchema>;

// ---- Bridge RPC ----
export const BridgeMethodSchema = z.enum([
  "pay.trigger",
  "balance.get",
  "profile.get",
  "phone.get",
  "transactions.list",
  "miniapp.ready",
  "miniapp.event",
]);
export type BridgeMethod = z.infer<typeof BridgeMethodSchema>;

export const BridgeRequestSchema = z.object({
  id: z.string(),
  method: BridgeMethodSchema,
  params: z.record(z.unknown()).optional(),
  appId: z.string(),
  timestamp: z.string().datetime(),
});
export type BridgeRequest = z.infer<typeof BridgeRequestSchema>;

export const BridgeResponseSchema = z.object({
  id: z.string(),
  ok: z.boolean(),
  result: z.unknown().optional(),
  error: z
    .object({
      code: z.number().int(),
      message: z.string(),
    })
    .optional(),
  timestamp: z.string().datetime(),
});
export type BridgeResponse = z.infer<typeof BridgeResponseSchema>;

export const PayTriggerParamsSchema = z.object({
  amount: z.string().regex(/^\d+$/),
  currency: z.string().default("KES"),
  reference: z.string().min(1),
  description: z.string().optional(),
  metadata: z.record(z.string()).optional(),
});
export type PayTriggerParams = z.infer<typeof PayTriggerParamsSchema>;

export const MiniAppEventSchema = z.object({
  type: z.string(),
  payload: z.record(z.unknown()),
  timestamp: z.string().datetime(),
});
export type MiniAppEvent = z.infer<typeof MiniAppEventSchema>;

export const MiniAppPermissionRequestSchema = z.object({
  appId: z.string(),
  scopes: z.array(MiniAppScopeSchema),
  userId: z.string().uuid(),
});
export type MiniAppPermissionRequest = z.infer<typeof MiniAppPermissionRequestSchema>;

export const MiniAppPermissionGrantSchema = z.object({
  appId: z.string(),
  userId: z.string().uuid(),
  scopes: z.array(MiniAppScopeSchema),
  grantedAt: z.string().datetime(),
});
export type MiniAppPermissionGrant = z.infer<typeof MiniAppPermissionGrantSchema>;

export {
  MiniAppScopeSchema,
  MiniAppManifestSchema,
  MiniAppRegistrationInputSchema,
  MiniAppSchema,
  BridgeRequestSchema,
  BridgeResponseSchema,
  PayTriggerParamsSchema,
  MiniAppEventSchema,
  MiniAppPermissionRequestSchema,
  MiniAppPermissionGrantSchema,
};
