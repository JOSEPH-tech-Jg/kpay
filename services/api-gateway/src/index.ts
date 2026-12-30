// index.ts
// Re-export middleware & routes for consumers / tests.

export { authJwt, requireBiometricBinding, signAccessToken, type AuthRequest } from "./middleware/auth-jwt";
export { idempotencyGuard, completeIdempotency, releaseIdempotencyLock, type IdempotencyContext } from "./middleware/idempotency-guard";
export { rateLimiter, msisdnRateLimiter, type RateLimitResult } from "./middleware/rate-limiter";
export { telecomIpWhitelist } from "./middleware/telecom-ip-whitelist";
