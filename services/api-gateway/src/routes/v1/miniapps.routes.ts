// routes/v1/miniapps.routes.ts
// Mini-App registry, manifest verification & permissions.

import { Router } from "express";
import { z } from "zod";
import { authJwt } from "../../middleware/auth-jwt";
import type { AuthRequest } from "../../middleware/auth-jwt";
import { rateLimiter } from "../../middleware/rate-limiter";

const router = Router();

router.use(rateLimiter({ maxRequests: 120, windowSeconds: 60 }));

// GET /v1/miniapps - list registered Mini-Apps
router.get("/", authJwt, async (_req, res) => {
  res.json({
    miniapps: [],
  });
});

// POST /v1/miniapps - register a new Mini-App
router.post(
  "/",
  authJwt,
  async (req, res) => {
    const body = z.object({
      name: z.string().min(1).max(100),
      version: z.string().min(1).max(20),
      description: z.string().optional().max(500),
      author: z.string().min(1).max(100),
      entryUrl: z.string().url(),
      scopes: z.array(z.string()).default([]),
      webhookUrl: z.string().url().optional(),
    }).parse(req.body);

    const appId = "miniapp_" + crypto.randomUUID?.().replace(/-/g, "") ?? Math.random().toString(36);

    res.status(201).json({
      appId,
      manifest: {
        appId,
        name: body.name,
        version: body.version,
        description: body.description,
        author: body.author,
        entryUrl: body.entryUrl,
        scopes: body.scopes,
        webhookUrl: body.webhookUrl,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      status: "pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  },
);

// GET /v1/miniapps/:appId/manifest - fetch manifest for a Mini-App
router.get("/:appId/manifest", authJwt, async (req, res) => {
  const { appId } = req.params;
  res.json({
    appId,
    name: "Sample Mini-App",
    version: "1.0.0",
    entryUrl: "https://miniapp.kpay.example",
    scopes: [],
    createdAt: new Date().toISOString(),
  });
});

export default router;
