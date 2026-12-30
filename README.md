# KPay — Kenyan Mobile Money Super-App Platform

KPay is a full-stack fintech platform for Kenya that unifies M-Pesa (Daraja), Airtel Money, PesaLink, EMVCo QR, NFC tap-to-pay, cross-border stablecoin rails, merchant POS, consumer mobile app, Mini-Apps, and a KRA eTIMS tax layer — all grounded in an immutable double-entry ledger.

## Architecture

```
kpay/
├── packages/              # Shared TypeScript contracts & SDKs
│   ├── shared-types       # Zod schemas & TS contracts (ledger, rails, miniapp)
│   ├── crypto-security    # Tokenization, HMAC, PII encryption, idempotency
│   └── miniapp-bridge-sdk # SDK third-party devs install for Mini-Apps
├── services/              # Backend microservices
│   ├── api-gateway               # Edge routing, auth, rate limiting, webhooks
│   ├── ledger-engine             # Immutable double-entry accounting (ACID)
│   ├── payment-rails-adapter     # Kenyan & cross-border payment rails
│   └── risk-compliance-service   # Fraud scoring, KYC/AML, KRA eTIMS
├── apps/                  # Frontend applications
│   ├── consumer-mobile-app        # React Native / Expo super-app
│   ├── merchant-pos-web           # React + Vite POS & analytics dashboard
│   └── sample-miniapp-restaurant  # Reference Mini-App
├── tests/                 # Integration & load tests
├── infrastructure/        # Docker, nginx, Terraform
└── .github/workflows/     # CI/test/lint & zero-downtime deployment
```

## Tech Stack

- **Monorepo:** Turborepo + pnpm workspaces
- **Language:** TypeScript (strict)
- **Backend:** Node.js, Express/Fastify-style services, Prisma ORM, PostgreSQL, Redis
- **Payments:** M-Pesa Daraja, Airtel Money, PesaLink ISO 20022, EMVCo QR, NFC/HCE
- **Mobile:** React Native / Expo
- **Web:** React + Vite
- **Testing:** Vitest/Jest, k6 load tests

## Prerequisites

- Node.js >= 20
- pnpm >= 9
- Docker & Docker Compose (for local infra: Postgres + Redis)

## Quick Start (Docker)

```bash
# 1. Clone / open this folder
cd kpay

# 2. Configure environment
cp .env.example .env
# Edit .env with your M-Pesa / Airtel / KRA credentials

# 3. Install dependencies
pnpm install

# 4. Start infrastructure (Postgres + Redis)
docker compose up -d postgres redis

# 5. Generate Prisma client & push schema
pnpm db:generate
pnpm db:push

# 6. Build all packages & services
pnpm build

# 7. Start everything
docker compose up -d
```

## Manual / Dev Start

```bash
pnpm install
pnpm db:generate
pnpm db:push
pnpm dev        # runs all services + apps in parallel via Turbo
```

## Key Scripts

| Script | Description |
|--------|-------------|
| `pnpm build` | Build all workspace packages, services, and apps |
| `pnpm dev` | Run all services/apps in dev mode (parallel) |
| `pnpm lint` | Lint the whole monorepo |
| `pnpm test` | Run unit tests |
| `pnpm test:integration` | Run integration tests (idempotency, double-entry, QR checkout) |
| `pnpm db:generate` | Generate Prisma clients |
| `pnpm db:push` | Push Prisma schema to the database |

## Core Guarantees

1. **Double-entry invariant:** Every journal entry posts debits == credits (atomic transaction).
2. **Idempotency:** Redis distributed locks prevent double-spend on duplicate telecom callbacks.
3. **ACID ledger:** Immutable, append-only journal with audit trail.
4. **mTLS for telecom callbacks:** Nginx enforces strict Safaricom/Airtel callback IP verification.
5. **Field-level encryption:** National ID, PIN, and PII encrypted with AES-256-GCM.
6. **KRA eTIMS:** Automated digital tax receipt payloads for every taxable transaction.

## Security

- Short-lived JWTs + biometric device binding
- AES-256-GCM field-level encryption (National ID/PIN)
- HMAC verification for webhook payloads
- Rate limiting per IP & MSISDN (sliding window)
- Telecom callback IP whitelisting

## License

Private — KPay Platform. All rights reserved.
