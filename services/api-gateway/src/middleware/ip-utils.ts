// ip-utils.ts (kept for import compatibility; logic lives in telecom-ip-whitelist.ts)

export function ipToNumber(ip: string): number | null {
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

export function cidrMatch(client: number, parsed: { ip: number; mask: number }): boolean {
  const mask = parsed.mask === 0 ? 0 : (0xffffffff << (32 - parsed.mask)) >>> 0;
  return (client & mask) === (parsed.ip & mask);
}
