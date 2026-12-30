// middleware/telecom-ip-whitelist.ts
// Strict Safaricom/Airtel callback IP verification (mTLS-style network control).

import { Request, Response, NextFunction } from "express";
import { ipToNumber, cidrMatch } from "./ip-utils";

export interface WhitelistOptions {
  /** Comma-separated list of CIDRs or single IPs from env (MPESA_CALLBACK_IPS / AIRTEL_CALLBACK_IPS). */
  allowedCidrs: string[];
  /** Header that carries the real client IP when behind a proxy/load balancer. */
  realIpHeader?: string;
}

export function telecomIpWhitelist(opts: WhitelistOptions) {
  const { allowedCidrs, realIpHeader = "x-forwarded-for" } = opts;
  const parsed = allowedCidrs.map((c) => parseCidr(c)).filter((c) => c !== null);

  return function whitelist(req: Request, res: Response, next: NextFunction): void {
    const clientIp = getClientIp(req, realIpHeader);
    if (!clientIp) {
      res.status(403).json({ error: "forbidden", message: "unable to determine client IP" });
      return;
    }

    if (isIpAllowed(clientIp, parsed)) {
      next();
      return;
    }

    res.status(403).json({ error: "forbidden", message: "telecom callback IP not whitelisted" });
  };
}

function getClientIp(req: Request, header: string): string | null {
  const forwarded = req.headers[header];
  if (Array.isArray(forwarded)) {
    return forwarded[0].split(",")[0].trim() || null;
  }
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim() || null;
  }
  return req.ip ?? null;
}

interface ParsedCidr { ip: number; mask: number; }

function parseCidr(cidr: string): ParsedCidr | null {
  const trimmed = cidr.trim();
  if (!trimmed) return null;
  const [ipPart, bitsPart] = trimmed.split("/");
  const ip = ipToNumber(ipPart);
  if (ip === null) return null;
  const mask = bitsPart ? parseInt(bitsPart, 10) : 32;
  if (Number.isNaN(mask) || mask < 0 || mask > 32) return null;
  return { ip, mask };
}

function ipToNumber(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    const v = parseInt(p, 10);
    if (Number.isNaN(v) || v < 0 || v > 255) return null;
    num = (num << 8) | v;
  }
  return num >>> 0;
}

function cidrMatch(client: number, parsed: ParsedCidr): boolean {
  const mask = parsed.mask === 0 ? 0 : (0xffffffff << (32 - parsed.mask)) >>> 0;
  return (client & mask) === (parsed.ip & mask);
}

function isIpAllowed(clientIp: string, parsed: ParsedCidr[]): boolean {
  const client = ipToNumber(clientIp);
  if (client === null) return false;
  return parsed.some((p) => cidrMatch(client, p));
}
