# KPay Kenya — Regulatory & Licensing Roadmap
## Central Bank of Kenya (CBK) Compliance Path

---

## 1. Required Licenses

To operate KPay as a live payments platform in Kenya, you need:

| License | Issuer | Purpose | Timeline |
|---------|--------|---------|----------|
| **Payment Service Provider (PSP)** | Central Bank of Kenya | Issue e-money, process payments, operate wallet | 6–12 months |
| **Money Remittance License** | CBK | Cross-border transfers (KES ↔ USD/RMB/USDT) | 6–12 months |
| **Data Protection Registration** | Office of the Data Protection Commissioner (ODPC) | Process personal data (National ID, phone, KYC) | 1–2 months |
| **KRA PIN / Tax Compliance** | Kenya Revenue Authority | eTIMS tax receipts, corporate tax | 1–2 months |

---

## 2. Phase-by-Phase Roadmap

### Phase 1 — Sandbox & Legal Prep (Months 0–3)

| Task | Description | Owner | Est. Cost |
|------|-------------|-------|-----------|
| Incorporate KPay Kenya Ltd | Register company with Registrar of Companies | Legal | KES 30,000 |
| Engage payments lawyer | CBK licensing specialist | Legal counsel | KES 500,000 |
| Safaricom Daraja sandbox | Register developer account, get test keys | Tech team | Free |
| Airtel Money sandbox | Register API account, get test keys | Tech team | Free |
| Build sandbox demo | Current localhost KPay server | Tech team | Done |
| Draft ToS & Privacy Policy | User terms, data handling, dispute resolution | Legal | KES 200,000 |

### Phase 2 — CBK Application Prep (Months 3–6)

| Task | Description | Owner | Est. Cost |
|------|-------------|-------|-----------|
| Open trust account | Commercial bank account for customer float | Treasury | KES 10,000/mo |
| Capital adequacy | CBK requires minimum capital (varies by license class) | Finance | TBD |
| AML/KYC framework | Customer identification, transaction monitoring, SAR reporting | Compliance | KES 300,000 |
| IT security audit | Penetration test, ISO 27001 alignment | Security | KES 500,000 |
| Data Protection registration | Register with ODPC as data controller | Legal | KES 5,000 |
| Appoint officers | Money Laundering Reporting Officer (MLRO), Compliance Officer | HR | KES 100,000/mo |

### Phase 3 — CBK License Application (Months 6–10)

| Task | Description | Owner |
|------|-------------|-------|
| Submit PSP application | Form, business plan, financial projections, org structure | Legal |
| CBK due diligence | Background checks on directors, shareholders | CBK |
| Site inspection | Office, systems, security controls | CBK |
| License granted | PSP / e-money provider license issued | CBK |

### Phase 4 — Production Pilot (Months 10–14)

| Task | Description | Owner |
|------|-------------|-------|
| Production credentials | Live Daraja/Airtel keys (replace sandbox) | Partnerships |
| Deploy to AWS/Azure | Terraform infra from `/infrastructure/terraform/` | DevOps |
| Merchant onboarding | 50–100 pilot merchants (QR + NFC till) | BD |
| Live transactions | Real KES through licensed rails | Ops |
| eTIMS integration | Connect to KRA test environment | Finance |

### Phase 5 — Full Commercial Launch (Months 14–18)

| Task | Description | Owner |
|------|-------------|-------|
| Mini-App marketplace | Third-party developer onboarding | Product |
| Cross-border corridor | KES ↔ USDT/USDC stablecoin pairs | Partnerships |
| Credit module | Partner with licensed digital lender | Finance |
| Agent network | Cash-in/cash-out agents across Kenya | Ops |

---

## 3. Key Kenyan Regulators & Contacts

| Regulator | Role | Website |
|-----------|------|---------|
| Central Bank of Kenya | PSP licensing, payment system oversight | www.centralbank.go.ke |
| Office of the Data Protection Commissioner | Data privacy registration | www.dataprotection.go.ke |
| Kenya Revenue Authority | Tax compliance, eTIMS | www.kra.go.ke |
| Communications Authority | SIM registration, telecom compliance | www.ca.go.ke |
| IPRS | National ID / KRA PIN verification | www.iprs.go.ke |

---

## 4. Estimated Capital Requirements

| Item | Est. Cost (KES) | Notes |
|------|----------------|-------|
| Company incorporation | 30,000 | One-time |
| Legal counsel | 700,000 | Phase 1-3 |
| IT security audit | 500,000 | One-time |
| CBK application fees | TBD | Set by CBK |
| Minimum capital | TBD | License-class dependent |
| Trust account setup | 10,000 | One-time + monthly |
| Compliance officer salary | 1,200,000/yr | Phase 2+ |
| Server infrastructure | 50,000/mo | AWS/Azure |

**Total Phase 1–3 estimate: KES 2–5 million** (before CBK minimum capital)

---

## 5. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| CBK license delayed | Start with sandbox demo; partner with existing PSP as agent |
| Telco API changes | Abstract adapters (`daraja.adapter.ts`, `airtel.adapter.ts`) — swap rails without rewriting |
| Fraud / double-spend | Idempotency locks + Redis distributed lock + double-entry invariant |
| Data breach | AES-256-GCM field encryption (National ID, PIN) + regular audits |
| Liquidity / float | Segregated trust account; daily reconciliation |

---

## 6. Immediate Next Steps (Next 30 Days)

1. **This week:** Review the localhost demo at `http://localhost:3000` (login: `254700000001` / `1234`)
2. **Week 2:** Incorporate KPay Kenya Ltd; engage CBK payments lawyer
3. **Week 3:** Register Safaricom Daraja + Airtel Money sandbox developer accounts
4. **Week 4:** Present demo + roadmap to all 4 investors; approve Phase 1 budget

---

**Demo server:** http://localhost:3000  
**Demo credentials:** 254700000001 / 1234  
**Technical spec:** `kpay file structer.txt` (original project structure)
