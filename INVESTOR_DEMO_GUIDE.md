# KPAY — Super App for Kenya (Alipay Model)
## Investor Demo Guide & Regulatory Roadmap

---

## 1. What Is KPay?

KPay is a **Kenyan super-app** modeled on Alipay — one app where users can:
- **Pay** (wallet, P2P, QR, NFC, M-Pesa STK Push, Airtel Money)
- **Save & Invest** (money-market fund, "Kesha Fund" — Yu'e Bao equivalent)
- **Borrow** (credit-scored micro-loans — "Kesha Score" — Sesame Credit equivalent)
- **Pay Bills** (KPLC electricity, Nairobi Water, Zuku, KRA taxes)
- **Shop & Book** (Mini-App store: boda rides, groceries, school fees)
- **Trade Safely** (Escrow — two-phase hold for buyer/seller protection)
- **Go Green** (carbon points, "Kesha Green" — Ant Forest equivalent)
- **Send Abroad** (cross-border KES ↔ USD / RMB / USDT — Alipay+ equivalent)

## 2. Local Demo — How to Test

The demo server is running on **localhost:3000**.

### Start the server (if not running)
```bash
cd C:\Users\josep\OneDrive\Desktop\kpay/demo
node kpay-server.js
```

### Open in browser
```
http://localhost:3000
```

### Demo Login Credentials
| Field | Value |
|-------|-------|
| Phone | `254700000001` |
| PIN | `1234` |
| User | Wanjiku Mwangi (demo customer) |

### Features to Test
1. **Wallet** — Check balance across wallet/savings/investment pockets; top-up via M-Pesa/Airtel/PesaLink
2. **Transfer** — Send KES to `254700000002` (John Otieno); watch double-entry ledger post
3. **Credit (Kesha Score)** — View credit score (780/Excellent) and max loan offer
4. **Invest (Kesha Fund)** — Invest KES into the money-market fund; see daily yield
5. **Bills** — Pay Kenya Power (KPLC), Nairobi Water, KRA land rent
6. **QR** — Generate a dynamic QR; simulate customer scan
7. **STK Push** — Trigger M-Pesa STK Push; callback arrives in ~3 seconds
8. **Escrow** — Create a held-payment deal; release to seller
9. **Mini-Apps** — Open Boda-Boda, Mama Mboga, Soma School Fees, Shamba Credit
10. **Green** — View carbon points and trees planted
11. **Admin** — System overview (users, transactions, volume, uptime)

## 3. Feature Comparison — Alipay vs M-Pesa vs KPay

| Feature | Alipay (China) | M-Pesa (Kenya) | KPay (Kenya Demo) |
|---------|---------------|----------------|-------------------|
| Digital Wallet | ✅ | ✅ | ✅ |
| QR Payments | ✅ | Partial | ✅ (EMVCo dynamic/static) |
| P2P Transfers | ✅ | ✅ | ✅ (double-entry ledger) |
| Mini-App Store | ✅ (1,000+ apps) | ❌ | ✅ (SDK + container) |
| Credit Scoring | ✅ (Sesame Credit) | ❌ | ✅ (Kesha Score) |
| Wealth Fund | ✅ (Yu'e Bao) | ❌ | ✅ (Kesha Fund) |
| Bill Payments | ✅ | Limited | ✅ (KPLC, Water, KRA) |
| Escrow | ✅ | ❌ | ✅ (two-phase hold) |
| Green Points | ✅ (Ant Forest) | ❌ | ✅ (Kesha Green) |
| Cross-border | ✅ (Alipay+) | ❌ | ✅ (KES/USD/RMB/USDT) |
| NFC Tap-to-Pay | ✅ | Limited | ✅ (HCE token) |
| Double-Entry Ledger | Internal | Internal | ✅ (audit-visible) |

## 4. Architecture

```
KPay Super-App (React Native / Web)
    │
    ├─ Wallet Service (spending / savings / investment pockets)
    ├─ P2P Transfer (double-entry journal: debits == credits)
    ├─ QR & STK Push (M-Pesa Daraja adapter)
    ├─ Kesha Score (credit engine — payment history, utilization, etc.)
    ├─ Kesha Fund (money-market units, daily yield)
    ├─ Bills (KPLC, water, internet, KRA)
    ├─ Escrow (buyer holds funds → seller releases on delivery)
    ├─ Mini-App SDK (third-party devs build services inside KPay)
    ├─ Kesha Green (carbon points per green transaction)
    ├─ Cross-border (KES ↔ USD / RMB / USDT stablecoin)
    └─ Admin Dashboard (system overview, live settlements)
```

## 5. Regulatory Roadmap — Kenya (CBK License)

To go live in Kenya, KPay must obtain a **Payment Service Provider (PSP)** or **e-money issuer license** from the Central Bank of Kenya (CBK).

### Phase 1 — Sandbox Validation (0–60 days)
- [ ] Register on Safaricom Daraja Developer Portal → sandbox keys
- [ ] Register on Airtel Money API portal → sandbox keys
- [ ] Wire `daraja.adapter.ts` and `airtel.adapter.ts` to sandbox endpoints
- [ ] Run pilot transactions on localhost demo with 10–20 test users
- [ ] Validate double-entry ledger invariant (debits == credits)

### Phase 2 — Legal & Corporate (30–120 days)
- [ ] Incorporate Kenyan limited company (KPay Kenya Ltd)
- [ ] Engage Kenyan payments/regulatory lawyer
- [ ] Draft Terms of Service, Privacy Policy, AML/KYC policy
- [ ] Open commercial bank trust account for customer float
- [ ] Data Protection Act compliance (Office of the Data Protection Commissioner)

### Phase 3 — CBK License Application (90–180 days)
- [ ] Submit PSP / e-money provider application to CBK
- [ ] Provide: business plan, capital adequacy, KYC/AML framework, IT security audit
- [ ] Appoint compliance officer and money laundering reporting officer
- [ ] CBK review, site inspection, approval

### Phase 4 — Production Pilot (4–8 months)
- [ ] Deploy to AWS/Azure (Terraform configs in `/infrastructure/terraform/`)
- [ ] Migrate from sandbox to production Daraja/Airtel credentials
- [ ] Pilot with 50–100 merchants (QR + NFC till)
- [ ] Real KES transactions, live settlement feed

### Phase 5 — Full Launch (6–18 months)
- [ ] Launch Mini-App marketplace
- [ ] Cross-border stablecoin corridor (KES ↔ USDT/USDC)
- [ ] Credit-scored micro-loan module (partner with licensed lender)
- [ ] Scale to thousands of merchants and agents

## 6. What You Can Demo to Investors Today

```
1. Open http://localhost:3000
2. Login: 254700000001 / 1234
3. Show wallet balance across 3 pockets
4. Send KES 500 to John (254700000002) — see ledger post
5. Check Kesha Score (780) and loan offer
6. Invest KES 1,000 in Kesha Fund — see units + daily yield
7. Pay a KPLC electricity bill
8. Generate a merchant QR — simulate customer scan
9. Trigger M-Pesa STK Push — watch callback arrive
10. Open Boda-Boda Mini-App
11. View Admin Overview — total users, volume, uptime
```

## 7. Next Steps for Your Investor Group

1. **Review this demo** — every Alipay feature is present as a working prototype
2. **Decide on legal entity** — incorporate KPay Kenya Ltd
3. **Engage CBK consultant** — start the PSP license process
4. **Secure telco sandbox keys** — Safaricom Daraja + Airtel Money
5. **Budget for Phase 1–3** — legal, compliance, security audit, server infrastructure

---

**Server running:** http://localhost:3000  
**Demo credentials:** 254700000001 / 1234  
**Built for:** KPay investor group (4 investors)  
**Goal:** Alipay for Kenya — one app for payments, credit, savings, bills, and commerce
