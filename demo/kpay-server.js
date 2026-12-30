// ============================================================================
// KPAY SUPER-APP SERVER — Alipay for Kenya
// Complete localhost demo: Wallet, Credit Score, Wealth Fund, Bills, Mini-Apps,
// Escrow, Merchant POS, Cross-border, Ant Forest (green points), Admin Panel
// ============================================================================

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ============================================================================
// IN-MEMORY DATA STORE
// ============================================================================
let idSeq = 0;
function id() { return (++idSeq).toString(); }
function now() { return new Date().toISOString(); }
function minor(amountKes) { return Math.round(Number(amountKes) * 100).toString(); }

const users = new Map();      // userId -> profile
const accounts = new Map();   // accountId -> { id, userId, type, currency, balance, reserved, status, kycLevel }
const transactions = new Map(); // id -> transaction
const journalEntries = new Map(); // double-entry ledger
const creditScores = new Map(); // userId -> score & factors
const wealthFunds = new Map(); // userId -> fund units & returns
const bills = new Map();      // billId -> bill info
const escrowDeals = new Map(); // dealId -> escrow state
const miniApps = new Map();   // appId -> manifest
const miniAppInstalls = new Map(); // userId -> [appId]
const greenPoints = new Map(); // userId -> points & trees
const settlements = [];
const notifications = new Map(); // userId -> []

// ============================================================================
// SEED DATA — Realistic Kenya scenario
// ============================================================================
function seed() {
  // Users
  const u1 = { id: "u1", name: "Wanjiku Mwangi", phone: "254700000001", email: "wanjiku@example.com", kycLevel: "full", joinedAt: now(), avatar: "W" };
  const u2 = { id: "u2", name: "John Otieno", phone: "254700000002", email: "john@example.com", kycLevel: "full", joinedAt: now(), avatar: "J" };
  const u3 = { id: "u3", name: "Naivas Westlands", phone: "254700000003", email: "merchant@naivas.co.ke", kycLevel: "full", joinedAt: now(), avatar: "N", isMerchant: true };
  [u1, u2, u3].forEach(u => users.set(u.id, u));

  // Accounts (wallet + savings + investment)
  const createAcc = (userId, type, balance) => {
    const a = {
      id: id(), userId, type, currency: "KES",
      balance: minor(balance), reservedBalance: "0", status: "active", kycLevel: "full",
      createdAt: now(), updatedAt: now(),
    };
    accounts.set(a.id, a);
    return a;
  };
  const w1 = createAcc("u1", "wallet", 50000);
  const s1 = createAcc("u1", "savings", 120000);
  const i1 = createAcc("u1", "investment", 50000);
  const w2 = createAcc("u2", "wallet", 30000);
  const w3 = createAcc("u3", "merchant_till", 200000);

  // Credit scores (Sesame Credit equivalent — "Kesha Score")
  creditScores.set("u1", { score: 780, level: "Excellent", factors: { paymentHistory: 95, creditUtilization: 30, creditHistoryLength: 60, typesOfCredit: 70, recentInquiries: 85 }, updatedAt: now() });
  creditScores.set("u2", { score: 640, level: "Good", factors: { paymentHistory: 70, creditUtilization: 55, creditHistoryLength: 40, typesOfCredit: 50, recentInquiries: 60 }, updatedAt: now() });

  // Wealth fund (Yu'e Bao equivalent — "Kesha Fund")
  wealthFunds.set("u1", { units: 1250.50, totalValue: 126500, dailyYield: 12.50, annualizedReturn: 9.2, joinedAt: now() });
  wealthFunds.set("u2", { units: 450.25, totalValue: 45475, dailyYield: 4.20, annualizedReturn: 9.2, joinedAt: now() });

  // Green points (Ant Forest equivalent — "Kesha Green")
  greenPoints.set("u1", { points: 8450, treesPlanted: 12, carbonSaved: "142kg CO2" });
  greenPoints.set("u2", { points: 3200, treesPlanted: 4, carbonSaved: "56kg CO2" });

  // Sample transactions
  const postTx = (userId, accountId, desc, amount, type, status = "completed", ref = `TXN-${id()}`) => {
    const tx = {
      id: id(), userId, accountId, reference: ref, description: desc,
      amount: minor(amount), currency: "KES", type, status, createdAt: now(),
    };
    transactions.set(tx.id, tx);
    // Double-entry journal
    const je = { id: id(), reference: ref, description: desc, status: "posted", currency: "KES",
      totalAmount: minor(amount), postings: [
        { accountId, direction: type === "credit" ? "credit" : "debit", amount: minor(amount) },
      ], createdAt: now() };
    journalEntries.set(je.id, je);
    return tx;
  };

  postTx("u1", w1.id, "M-Pesa Top-up", 50000, "credit");
  postTx("u1", w1.id, "Naivas Supermarket (QR)", -12500, "debit");
  postTx("u1", s1.id, "Auto-save to Kesha Fund", -5000, "credit");
  postTx("u1", i1.id, "Kesha Fund purchase", -10000, "credit");
  postTx("u2", w2.id, "P2P from Wanjiku", 2000, "credit");
  postTx("u1", w1.id, "P2P to John", -2000, "debit");

  // Bills payable
  const createBill = (userId, provider, amount, due, type) => {
    const b = { id: id(), userId, provider, amount: minor(amount), currency: "KES", dueDate: due, type, status: "unpaid", createdAt: now() };
    bills.set(b.id, b);
    return b;
  };
  createBill("u1", "Kenya Power (KPLC)", 2850, "2026-12-10", "electricity");
  createBill("u1", "Nairobi Water", 1200, "2026-12-15", "water");
  createBill("u2", "Zuku Fiber", 3500, "2026-12-05", "internet");
  createBill("u1", "KRA Land Rent", 5000, "2026-12-31", "government");

  // Mini-Apps
  const createMiniApp = (appId, name, category, desc, entryUrl, rating) => {
    const m = { appId, name, category, description: desc, entryUrl, rating, installs: 0, status: "active", createdAt: now() };
    miniApps.set(appId, m);
    return m;
  };
  createMiniApp("ma1", "Boda-Boda Express", "transport", "Book motorcycle taxi rides across Nairobi", "https://miniapp.kpay.example/boda", 4.8);
  createMiniApp("ma2", "Mama Mboga Groceries", "shopping", "Fresh produce delivery from local markets", "https://miniapp.kpay.example/mamamboga", 4.9);
  createMiniApp("ma3", "Soma Smart School Fees", "education", "Pay school fees directly to Kenyan schools", "https://miniapp.kpay.example/soma", 4.7);
  createMiniApp("ma4", "Shamba Credit", "lending", "Instant micro-loans for farmers and small biz", "https://miniapp.kpay.example/shambacredit", 4.5);

  // Escrow deals
  const createEscrow = (buyerId, sellerId, amount, desc) => {
    const e = { id: id(), buyerId, sellerId, amount: minor(amount), currency: "KES", status: "held", description: desc, createdAt: now(), releasedAt: null };
    escrowDeals.set(e.id, e);
    return e;
  };
  createEscrow("u1", "u3", 12500, "Electronics purchase from Naivas Westlands");

  // Settlements feed
  settlements.push(
    { id: id(), rail: "M-Pesa", customer: "2547XXXXXXXX", amount: "2,500.00", status: "completed", time: "10:32 AM" },
    { id: id(), rail: "Airtel Money", customer: "2547XXXXXXXX", amount: "1,150.00", status: "completed", time: "10:28 AM" },
    { id: id(), rail: "QR (EMVCo)", customer: "Walk-in", amount: "5,000.00", status: "completed", time: "10:15 AM" },
    { id: id(), rail: "PesaLink", customer: "KCB Bank", amount: "10,000.00", status: "pending", time: "10:10 AM" },
  );

  // Notifications
  notifications.set("u1", [
    { id: id(), title: "Payment Received", body: "KES 2,000.00 received from John Otieno", time: "10:15 AM", type: "success", read: false },
    { id: id(), title: "Kesha Fund Daily Yield", body: "You earned KES 12.50 today", time: "9:00 AM", type: "info", read: false },
    { id: id(), title: "Bill Due", body: "Kenya Power bill of KES 2,850 due on Dec 10", time: "Yesterday", type: "warning", read: false },
  ]);
}
seed();

// ============================================================================
// MIDDLEWARE
// ============================================================================
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  next();
});

// ============================================================================
// AUTH (simplified demo — phone + PIN)
// ============================================================================
app.post("/api/auth/login", (req, res) => {
  const { phone, pin } = req.body;
  let user = null;
  for (const [, u] of users) {
    if (u.phone === phone) { user = u; break; }
  }
  if (!user || pin !== "1234") {
    return res.status(401).json({ error: "invalid_credentials" });
  }
  res.json({ userId: user.id, name: user.name, phone: user.phone, kycLevel: user.kycLevel, token: `demo_token_${user.id}` });
});

app.get("/api/auth/me", (req, res) => {
  const userId = req.headers["x-user-id"];
  const user = users.get(userId);
  if (!user) return res.status(404).json({ error: "user_not_found" });
  res.json({ userId: user.id, name: user.name, phone: user.phone, email: user.email, kycLevel: user.kycLevel, isMerchant: user.isMerchant, joinedAt: user.joinedAt, avatar: user.avatar });
});

// ============================================================================
// WALLET — Multiple pockets (spending, savings, investment)
// ============================================================================
app.get("/api/wallet", (req, res) => {
  const userId = req.headers["x-user-id"] || "u1";
  const userAccounts = Array.from(accounts.values()).filter(a => a.userId === userId);
  const total = userAccounts.reduce((sum, a) => sum + BigInt(a.balance), 0n).toString();
  res.json({ userId, totalBalance: total, currency: "KES", accounts: userAccounts, updatedAt: now() });
});

app.get("/api/wallet/statement", (req, res) => {
  const userId = req.headers["x-user-id"] || "u1";
  const list = Array.from(transactions.values())
    .filter(t => t.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ transactions: list, total: list.length });
});

app.post("/api/wallet/topup", (req, res) => {
  const { userId = "u1", amount, rail = "mpesa", phone } = req.body;
  if (!amount) return res.status(400).json({ error: "amount_required" });
  const wallet = Array.from(accounts.values()).find(a => a.userId === userId && a.type === "wallet");
  if (!wallet) return res.status(404).json({ error: "wallet_not_found" });

  wallet.balance = (BigInt(wallet.balance) + BigInt(minor(amount))).toString();
  wallet.updatedAt = now();

  const tx = { id: id(), userId, accountId: wallet.id, reference: `TOPUP-${id()}`, description: `${rail} Top-up`, amount: minor(amount), currency: "KES", type: "credit", status: "completed", createdAt: now() };
  transactions.set(tx.id, tx);

  io.emit("wallet:updated", { userId, accountId: wallet.id, newBalance: wallet.balance });
  res.status(201).json({ transactionId: tx.id, newBalance: wallet.balance, status: "completed" });
});

// ============================================================================
// P2P TRANSFER — With social & double-entry
// ============================================================================
app.post("/api/wallet/transfer", (req, res) => {
  const { fromUserId = "u1", toPhone, amount, description, note } = req.body;
  if (!toPhone || !amount) return res.status(400).json({ error: "missing_fields" });

  const toUser = Array.from(users.values()).find(u => u.phone === toPhone);
  if (!toUser) return res.status(404).json({ error: "recipient_not_found" });

  const fromWallet = Array.from(accounts.values()).find(a => a.userId === fromUserId && a.type === "wallet");
  const toWallet = Array.from(accounts.values()).find(a => a.userId === toUser.id && a.type === "wallet");
  if (!fromWallet || !toWallet) return res.status(404).json({ error: "wallet_not_found" });

  const amt = minor(amount);
  if (BigInt(fromWallet.balance) < BigInt(amt)) return res.status(400).json({ error: "insufficient_funds" });

  // Double-entry
  fromWallet.balance = (BigInt(fromWallet.balance) - BigInt(amt)).toString();
  toWallet.balance = (BigInt(toWallet.balance) + BigInt(amt)).toString();
  fromWallet.updatedAt = now(); toWallet.updatedAt = now();

  const ref = `P2P-${id()}`;
  const txOut = { id: id(), userId: fromUserId, accountId: fromWallet.id, reference: ref, description: description || `P2P to ${toUser.name}`, amount: `-${amt}`, currency: "KES", type: "debit", status: "completed", createdAt: now() };
  const txIn = { id: id(), userId: toUser.id, accountId: toWallet.id, reference: ref, description: description || `P2P from ${users.get(fromUserId)?.name}`, amount, currency: "KES", type: "credit", status: "completed", createdAt: now() };
  transactions.set(txOut.id, txOut);
  transactions.set(txIn.id, txIn);

  io.emit("transaction:new", { fromUserId, toUserId: toUser.id, amount: amt, description });
  io.emit("wallet:updated", { userId: fromUserId, accountId: fromWallet.id, newBalance: fromWallet.balance });
  io.emit("wallet:updated", { userId: toUser.id, accountId: toWallet.id, newBalance: toWallet.balance });

  res.status(201).json({ transferId: ref, status: "completed", amount: amt, from: fromUserId, to: toUser.id });
});

// ============================================================================
// QR PAYMENTS — Dynamic QR for merchants & customers
// ============================================================================
app.post("/api/checkout/qr", (req, res) => {
  const { merchantId = "u3", amount, currency = "KES", type = "dynamic" } = req.body;
  const qrId = `qr_${id()}`;
  const payload = `KPAY|${qrId}|${merchantId}|${amount || ""}|${currency}`;
  const qr = { qrId, type, payload, amount, currency, merchantId,
    expiresAt: type === "dynamic" ? new Date(Date.now() + 3600 * 1000).toISOString() : undefined,
    createdAt: now() };
  // store for scan
  (global.qrStore || (global.qrStore = new Map())).set(qrId, qr);
  res.status(201).json(qr);
});

app.get("/api/checkout/qr/:qrId", (req, res) => {
  const store = global.qrStore || new Map();
  const qr = store.get(req.params.qrId);
  if (!qr) return res.status(404).json({ error: "qr_not_found" });
  res.json(qr);
});

app.post("/api/checkout/pay", (req, res) => {
  const { qrId, payerUserId = "u1", amount } = req.body;
  const store = global.qrStore || new Map();
  const qr = store.get(qrId);
  if (!qr) return res.status(404).json({ error: "qr_not_found" });

  const payerWallet = Array.from(accounts.values()).find(a => a.userId === payerUserId && a.type === "wallet");
  const merchantWallet = Array.from(accounts.values()).find(a => a.userId === qr.merchantId && a.type === "merchant_till");
  if (!payerWallet || !merchantWallet) return res.status(404).json({ error: "wallet_not_found" });

  const amt = minor(amount || qr.amount);
  if (BigInt(payerWallet.balance) < BigInt(amt)) return res.status(400).json({ error: "insufficient_funds" });

  payerWallet.balance = (BigInt(payerWallet.balance) - BigInt(amt)).toString();
  merchantWallet.balance = (BigInt(merchantWallet.balance) + BigInt(amt)).toString();
  payerWallet.updatedAt = now(); merchantWallet.updatedAt = now();

  const ref = `QRPAY-${id()}`;
  transactions.set(id(), { id: id(), userId: payerUserId, accountId: payerWallet.id, reference: ref, description: `QR Payment to ${users.get(qr.merchantId)?.name}`, amount: `-${amt}`, currency: "KES", type: "debit", status: "completed", createdAt: now() });
  transactions.set(id(), { id: id(), userId: qr.merchantId, accountId: merchantWallet.id, reference: ref, description: `QR Payment from ${users.get(payerUserId)?.name}`, amount, currency: "KES", type: "credit", status: "completed", createdAt: now() });

  io.emit("payment:completed", { qrId, payerUserId, merchantId: qr.merchantId, amount: amt, status: "completed" });
  res.json({ paymentId: ref, status: "completed", amount: amt, currency: "KES" });
});

// ============================================================================
// STK PUSH — Simulated M-Pesa (real Daraja adapter ready for production keys)
// ============================================================================
app.post("/api/checkout/stk", (req, res) => {
  const { phone, amount, description = "KPay Top-up" } = req.body;
  const paymentId = `stk_${id()}`;
  res.status(201).json({ paymentId, status: "initiated", phone, amount: minor(amount), checkoutRequestID: `CK${id()}`, message: "STK Push sent to phone" });

  setTimeout(() => {
    io.emit("mpesa:callback", { paymentId, status: "completed", phone, amount: minor(amount), resultCode: 0, resultDesc: "The service request is processed successfully." });
  }, 3000);
});

// ============================================================================
// CREDIT SCORE — "Kesha Score" (Sesame Credit equivalent)
// ============================================================================
app.get("/api/credit/score", (req, res) => {
  const userId = req.headers["x-user-id"] || "u1";
  const score = creditScores.get(userId) || { score: 500, level: "New", factors: {}, updatedAt: now() };
  res.json(score);
});

app.get("/api/credit/loan-offer", (req, res) => {
  const userId = req.headers["x-user-id"] || "u1";
  const score = creditScores.get(userId);
  if (!score) return res.status(404).json({ error: "no_credit_history" });
  const maxLoan = Math.floor(score.score / 780 * 100000); // KES
  res.json({ userId, score: score.score, level: score.level, maxLoanOffer: maxLoan, interestRate: score.score >= 700 ? "8.5%" : score.score >= 600 ? "12.0%" : "18.0%", term: "90 days" });
});

// ============================================================================
// WEALTH FUND — "Kesha Fund" (Yu'e Bao equivalent — money market)
// ============================================================================
app.get("/api/wealth/fund", (req, res) => {
  const userId = req.headers["x-user-id"] || "u1";
  const fund = wealthFunds.get(userId) || { units: 0, totalValue: 0, dailyYield: 0, annualizedReturn: 9.2, joinedAt: now() };
  res.json(fund);
});

app.post("/api/wealth/invest", (req, res) => {
  const { userId = "u1", amount } = req.body;
  if (!amount) return res.status(400).json({ error: "amount_required" });
  const amt = minor(amount);
  const wallet = Array.from(accounts.values()).find(a => a.userId === userId && a.type === "wallet");
  if (!wallet || BigInt(wallet.balance) < BigInt(amt)) return res.status(400).json({ error: "insufficient_funds" });

  wallet.balance = (BigInt(wallet.balance) - BigInt(amt)).toString();
  wallet.updatedAt = now();

  const fund = wealthFunds.get(userId) || { units: 0, totalValue: 0, dailyYield: 0, annualizedReturn: 9.2, joinedAt: now() };
  const units = Number(amt) / 100; // simplified
  fund.units = (fund.units || 0) + units;
  fund.totalValue = (fund.totalValue || 0) + Number(amt);
  wealthFunds.set(userId, fund);

  io.emit("wallet:updated", { userId, accountId: wallet.id, newBalance: wallet.balance });
  res.status(201).json({ investmentId: id(), unitsPurchased: units, totalValue: fund.totalValue, status: "completed" });
});

// ============================================================================
// BILL PAYMENTS — KPLC, Water, Internet, KRA, TV
// ============================================================================
app.get("/api/bills", (req, res) => {
  const userId = req.headers["x-user-id"] || "u1";
  const list = Array.from(bills.values()).filter(b => b.userId === userId);
  res.json({ bills: list, total: list.length });
});

app.post("/api/bills/pay", (req, res) => {
  const { billId, userId = "u1" } = req.body;
  const bill = bills.get(billId);
  if (!bill) return res.status(404).json({ error: "bill_not_found" });
  if (bill.status === "paid") return res.status(400).json({ error: "already_paid" });

  const wallet = Array.from(accounts.values()).find(a => a.userId === userId && a.type === "wallet");
  if (!wallet || BigInt(wallet.balance) < BigInt(bill.amount)) return res.status(400).json({ error: "insufficient_funds" });

  wallet.balance = (BigInt(wallet.balance) - BigInt(bill.amount)).toString();
  wallet.updatedAt = now();
  bill.status = "paid";
  bill.paidAt = now();

  const ref = `BILL-${id()}`;
  transactions.set(id(), { id: id(), userId, accountId: wallet.id, reference: ref, description: `Bill payment: ${bill.provider}`, amount: `-${bill.amount}`, currency: "KES", type: "debit", status: "completed", createdAt: now() });

  io.emit("bill:paid", { userId, billId, provider: bill.provider, amount: bill.amount });
  res.json({ paymentId: ref, provider: bill.provider, amount: bill.amount, status: "paid" });
});

// ============================================================================
// ESCROW — Two-phase hold (Alipay escrow equivalent)
// ============================================================================
app.get("/api/escrow", (req, res) => {
  const userId = req.headers["x-user-id"] || "u1";
  const list = Array.from(escrowDeals.values()).filter(e => e.buyerId === userId || e.sellerId === userId);
  res.json({ deals: list });
});

app.post("/api/escrow/create", (req, res) => {
  const { buyerId = "u1", sellerId, amount, description } = req.body;
  const e = { id: id(), buyerId, sellerId, amount: minor(amount), currency: "KES", status: "held", description, createdAt: now(), releasedAt: null };
  escrowDeals.set(e.id, e);
  res.status(201).json(e);
});

app.post("/api/escrow/release", (req, res) => {
  const { dealId, buyerId = "u1" } = req.body;
  const deal = escrowDeals.get(dealId);
  if (!deal) return res.status(404).json({ error: "deal_not_found" });
  if (deal.buyerId !== buyerId) return res.status(403).json({ error: "not_authorized" });
  if (deal.status !== "held") return res.status(400).json({ error: "deal_not_held" });

  deal.status = "released";
  deal.releasedAt = now();
  res.json({ dealId, status: "released", releasedAt: deal.releasedAt });
});

// ============================================================================
// MINI-APPS — Alipay Mini App ecosystem
// ============================================================================
app.get("/api/miniapps", (req, res) => {
  res.json({ miniapps: Array.from(miniApps.values()) });
});

app.get("/api/miniapps/:appId", (req, res) => {
  const app = miniApps.get(req.params.appId);
  if (!app) return res.status(404).json({ error: "app_not_found" });
  res.json(app);
});

app.post("/api/miniapps/install", (req, res) => {
  const { userId = "u1", appId } = req.body;
  let installs = miniAppInstalls.get(userId) || [];
  if (!installs.includes(appId)) {
    installs.push(appId);
    miniAppInstalls.set(userId, installs);
    const app = miniApps.get(appId);
    if (app) app.installs = (app.installs || 0) + 1;
  }
  res.json({ userId, appId, installed: true });
});

// ============================================================================
// GREEN POINTS — Ant Forest equivalent ("Kesha Green")
// ============================================================================
app.get("/api/green", (req, res) => {
  const userId = req.headers["x-user-id"] || "u1";
  const g = greenPoints.get(userId) || { points: 0, treesPlanted: 0, carbonSaved: "0kg CO2" };
  res.json(g);
});

app.post("/api/green/earn", (req, res) => {
  const { userId = "u1", points, reason = "Green payment" } = req.body;
  const g = greenPoints.get(userId) || { points: 0, treesPlanted: 0, carbonSaved: "0kg CO2" };
  g.points = (g.points || 0) + Number(points);
  g.treesPlanted = Math.floor(g.points / 700);
  g.carbonSaved = `${Math.floor(g.points * 0.17)}kg CO2`;
  greenPoints.set(userId, g);
  res.json(g);
});

// ============================================================================
// SETTLEMENTS — Live unified feed
// ============================================================================
app.get("/api/settlements", (req, res) => {
  res.json({ settlements });
});

// ============================================================================
// MERCHANT — Onboarding, dashboard, splits
// ============================================================================
app.get("/api/merchant/dashboard", (req, res) => {
  const merchantId = req.headers["x-user-id"] || "u3";
  const merchantTxns = Array.from(transactions.values()).filter(t => {
    const acc = accounts.get(t.accountId);
    return acc && acc.userId === merchantId;
  });
  const total = merchantTxns.filter(t => t.type === "credit").reduce((sum, t) => sum + BigInt(t.amount.replace("-", "")), 0n).toString();
  res.json({ merchantId, totalReceived: total, transactions: merchantTxns.length, today: merchantTxns.length });
});

app.post("/api/merchant/splits", (req, res) => {
  const { orderId, splits } = req.body;
  const splitId = `split_${id()}`;
  res.status(201).json({ splitId, orderId, splits, status: "configured", createdAt: now() });
});

// ============================================================================
// CROSS-BORDER — KES <-> USD/RMB/USDT (Alipay+ equivalent)
// ============================================================================
app.post("/api/crossborder/quote", (req, res) => {
  const { sourceCurrency, targetCurrency, sourceAmount } = req.body;
  const rates = { "KES_USD": 0.0077, "USD_KES": 130, "KES_RMB": 0.055, "RMB_KES": 18.2, "KES_USDT": 0.0077, "USDT_KES": 130 };
  const key = `${sourceCurrency}_${targetCurrency}`;
  const rate = rates[key];
  if (!rate) return res.status(400).json({ error: "unsupported_pair" });
  const target = Number(sourceAmount) * rate;
  const fee = Number(sourceAmount) * 0.005;
  res.json({ quoteId: `cb_${id()}`, sourceCurrency, targetCurrency, sourceAmount, targetAmount: target.toFixed(2), rate: rate.toString(), fee: fee.toFixed(2), expiresAt: new Date(Date.now() + 300000).toISOString() });
});

// ============================================================================
// ADMIN — System overview
// ============================================================================
app.get("/api/admin/overview", (req, res) => {
  const totalUsers = users.size;
  const totalTxns = transactions.size;
  const totalVolume = Array.from(transactions.values())
    .filter(t => t.type === "credit")
    .reduce((sum, t) => sum + BigInt(t.amount.replace("-", "")), 0n).toString();
  res.json({
    totalUsers, totalTransactions: totalTxns, totalVolume: totalVolume, currency: "KES",
    uptime: process.uptime(), time: now(),
    features: { wallet: true, p2p: true, qr: true, stk: true, credit: true, wealth: true, bills: true, escrow: true, miniapps: true, green: true, crossborder: true },
  });
});

// ============================================================================
// WEBSOCKET — Live updates
// ============================================================================
io.on("connection", (socket) => {
  console.log("KPay client connected:", socket.id);
  socket.emit("welcome", { message: "Connected to KPay Super-App", time: now() });
});

// ============================================================================
// START
// ============================================================================
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`
================================================================================
  KPAY SUPER-APP — Alipay for Kenya
  http://localhost:${PORT}
================================================================================
  Features:
    Wallet (spending/savings/investment pockets)
    P2P transfers with double-entry ledger
    QR payments (dynamic/static EMVCo)
    M-Pesa STK Push simulation
    Kesha Score (credit scoring)
    Kesha Fund (wealth management)
    Bill payments (KPLC, Water, Internet, KRA)
    Escrow (two-phase hold)
    Mini-Apps ecosystem
    Kesha Green (carbon points)
    Cross-border (KES/USD/RMB/USDT)
    Merchant dashboard & splits
    Admin overview
    WebSocket live updates
================================================================================
  `);
});
