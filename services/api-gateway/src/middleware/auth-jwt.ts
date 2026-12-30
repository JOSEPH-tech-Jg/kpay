// middleware/auth-jwt.ts
// Short-lived JWT + biometric device binding verification.

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import type { Account } from "@kpay/shared-types";

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    phoneNumber: string;
    kycLevel: string;
    deviceId?: string;
    biometricBound: boolean;
  };
  account?: Account;
}

const ACCESS_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const ACCESS_TTL = Number(process.env.JWT_ACCESS_TTL ?? 900);

export interface JwtPayload {
  sub: string;
  phone: string;
  deviceId?: string;
  biometricBound: boolean;
  kycLevel: string;
  iat?: number;
  exp?: number;
}

/**
 * Verify a short-lived access JWT and attach the user to the request.
 * Rejects tokens missing biometric device binding when required.
 */
export function authJwt(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "unauthorized", message: "missing bearer token" });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, ACCESS_SECRET) as JwtPayload;
    req.user = {
      userId: payload.sub,
      phoneNumber: payload.phone,
      deviceId: payload.deviceId,
      biometricBound: !!payload.biometricBound,
      kycLevel: payload.kycLevel,
    };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: "token_expired", message: "access token has expired" });
      return;
    }
    res.status(401).json({ error: "invalid_token", message: "invalid or malformed token" });
  }
}

/**
 * Issue a short-lived access JWT after successful login / biometric consent.
 */
export function signAccessToken(payload: Omit<JwtPayload, "iat" | "exp">): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_TTL, issuer: "kpay" });
}

/**
 * Middleware: require biometric device binding for sensitive operations
 * (large transfers, wallet funding, KYC updates).
 */
export function requireBiometricBinding(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user?.biometricBound) {
    res.status(403).json({
      error: "biometric_binding_required",
      message: "biometric device binding is required for this operation",
    });
    return;
  }
  next();
}
