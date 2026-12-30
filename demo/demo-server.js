// KPay Local Demo Server
// Self-contained Express server for investor testing on localhost
// Demonstrates: wallet, P2P transfers, QR checkout, STK Push, NFC, settlements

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

// ---- In-memory store ----
const accounts = new Map();
const journalEntries = new Map();
const transactions = new Map();
const qrCodes = new Map();
const nfcTokens = new Map();
const settlements = [];
let idSeq = 0;

function id() { return (++idSeq).toString(); }
function now() { return new Date().toISOString(); }
function minor(amountKes) { return Math.round(Number(amountKes) * 100).toString(); }

// ---- Seed data ----
function seed() {
  // Create demo accounts
  const acc1 = {
    id: id(), customerId: "cust_1", type: "wallet", currency: "KES",
    balance: "500000", reservedBalance: "0", status: "active", kycLevel: "full",
    createdAt: now(), updatedAt: now(),
  };
  const acc2 = {
    id: id(), customerId: "cust_2", type: "merchant_till", currency: "KES",
    balance: "1200000", reservedBalance: "0", status: "active", kycLevel: "full",
    createdAt: now(), updatedAt: now(),
  };
  accounts.set(acc1.id, acc1);
  accounts.set(acc2.id, acc2);

  // Seed some transactions
  const tx1 = {
    id: id(), reference: "TXN-001", description: "M-Pesa Top-up", status: "posted",
    currency: "KES", totalAmount: "500000", postings: [
      { accountId: acc1.id, direction: "credit", amount: "500000" },
    ], createdAt: now(),
  };
  const tx2 = {
    id: id(), reference: "TXN-002", description: "Naivas Supermarket (QR)", status: "posted",
    currency: "KES", totalAmount: "-125000", postings: [
      { accountId: acc1.id, direction: "debit", amount: "125000" },
      { accountId: acc2.id, direction: "credit", amount: "125000" },
    ], createdAt: now(),
  };
  transactions.set(tx1.id, tx1);
  transactions.set(tx2.id, tx2);

  // Seed settlements
  settlements.push(
    { id: id(), rail: "M-Pesa", customer: "2547XXXXXXXX", amount: "2,500.00", status: "completed", time: "10:32 AM" },
    { id: id(), rail: "Airtel Money", customer: "2547XXXXXXXX", amount: "1,150.00", status: "completed", time: "10:28 AM" },
    { id: id(), rail: "QR (EMVCo)", customer: "Walk-in", amount: "5,000.00", status: "completed", time: "10:15 AM" },
    { id: id(), rail: "PesaLink", customer: "KCB Bank", amount: "10,000.00", status: "pending", time: "10:10 AM" },
  );
}
seed();

// ============================================================================
// API Routes
// ============================================================================

// Health
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "kpay-demo", time: now() });
});

// ---- Wallet ----
app.get("/api/wallet/balance", (req, res) => {
  const accountId = req.query.accountId || "acc_1";
  // find first wallet account
  let acc = null;
  for (const [, a] of accounts) {
    if (a.type === "wallet") { acc = a; break; }
  }
  if (!acc) return res.status(404).json({ error: "account_not_found" });
  const available = BigInt(acc.balance) - BigInt(acc.reservedBalance);
  res.json({
    accountId: acc.id,
    currency: acc.currency,
    balance: acc.balance,
    reservedBalance: acc.reservedBalance,
    availableBalance: available.toString(),
    updatedAt: acc.updatedAt,
  });
});

app.get("/api/wallet/statement", (req, res) => {
  const list = Array.from(transactions.values()).map(t => ({
    id: t.id,
    reference: t.reference,
    description: t.description,
    amount: t.totalAmount,
    currency: t.currency,
    status: t.status,
    createdAt: t.createdAt,
  }));
  res.json({ transactions: list, total: list.length });
});

// ---- P2P Transfer ----
app.post("/api/wallet/transfer", (req, res) => {
  const { fromAccountId, toAccountId, amount, currency = "KES", description, idempotencyKey } = req.body;

  if (!fromAccountId || !toAccountId || !amount) {
    return res.status(400).json({ error: "missing_fields" });
  }

  const from = accounts.get(fromAccountId);
  const to = accounts.get(toAccountId);
  if (!from || !to) return res.status(404).json({ error: "account_not_found" });

  const amt = minor(amount);
  if (BigInt(from.balance) < BigInt(amt)) {
    return res.status(400).json({ error: "insufficient_funds" });
  }

  // Double-entry posting
  const ref = idempotencyKey || `trf_${id()}`;
  const entry = {
    id: id(), reference: ref, description: description || "P2P Transfer", status: "posted",
    currency, totalAmount: amt,
    postings: [
      { accountId: from.id, direction: "debit", amount: amt },
      { accountId: to.id, direction: "credit", amount: amt },
    ], createdAt: now(),
  };
  journalEntries.set(entry.id, entry);

  // Update balances
  from.balance = (BigInt(from.balance) - BigInt(amt)).toString();
  from.updatedAt = now();
  to.balance = (BigInt(to.balance) + BigInt(amt)).toString();
  to.updatedAt = now();

  const tx = {
    id: id(), reference: ref, description: entry.description, status: "completed",
    currency, totalAmount: `-${amt}`, postings: entry.postings, createdAt: now(),
  };
  transactions.set(tx.id, tx);

  // Emit via socket for live updates
  io.emit("transaction:new", tx);

  res.status(201).json({
    transferId: entry.id,
    fromAccountId: from.id,
    toAccountId: to.id,
    amount: amt,
    currency,
    status: "completed",
    description: entry.description,
    createdAt: entry.createdAt,
  });
});

// ---- Checkout: Initiate Payment ----
app.post("/api/checkout/initiate", (req, res) => {
  const { rail, direction, amount, currency = "KES", phoneNumber, description, idempotencyKey } = req.body;

  const paymentId = `pay_${id()}`;
  const result = {
    paymentId,
    rail,
    status: "initiated",
    externalReference: `ext_${paymentId}`,
    amount: minor(amount),
    currency,
    createdAt: now(),
  };

  // If STK push, simulate callback after 3 seconds
  if (rail === "mpesa" && phoneNumber) {
    setTimeout(() => {
      const cb = {
        MerchantRequestID: `MR${id()}`,
        CheckoutRequestID: `CK${id()}`,
        ResultCode: 0,
        ResultDesc: "The service request is processed successfully.",
        CallbackMetadata: { Item: [
          { Name: "Amount", Value: Number(amount) },
          { Name: "MpesaReceiptNumber", Value: `MPL${id()}` },
          { Name: "PhoneNumber", Value: phoneNumber },
        ] },
      };
      io.emit("mpesa:callback", { paymentId, callback: cb, status: "completed" });
      console.log("[M-Pesa STK] simulated success:", paymentId);
    }, 3000);
  }

  res.status(201).json(result);
});

// ---- QR ----
app.post("/api/checkout/qr", (req, res) => {
  const { amount, currency = "KES", merchantId, terminalId, storeId } = req.body;
  const qrId = `qr_${id()}`;
  const type = amount ? "dynamic" : "static";
  const payload = `KPAY|${qrId}|${merchantId || "demo"}|${amount || ""}|${currency}`;

  const qr = {
    qrId, type, payload, amount, currency,
    merchantId: merchantId || "demo_merchant",
    expiresAt: type === "dynamic" ? new Date(Date.now() + 3600 * 1000).toISOString() : undefined,
    createdAt: now(),
  };
  qrCodes.set(qrId, qr);

  res.status(201).json(qr);
});

app.get("/api/checkout/qr/:qrId", (req, res) => {
  const qr = qrCodes.get(req.params.qrId);
  if (!qr) return res.status(404).json({ error: "qr_not_found" });
  res.json(qr);
});

// ---- NFC ----
app.post("/api/checkout/nfc", (req, res) => {
  const { accountId, amount, currency = "KES", deviceId } = req.body;
  const tokenId = `hce_${crypto.randomBytes(12).toString("hex")}`;
  const nowTs = Math.floor(Date.now() / 1000);
  const expiresAt = nowTs + 300;

  const token = {
    tokenId, accountId, deviceId, amount: amount || undefined, currency,
    issuedAt: nowTs, expiresAt,
    signature: crypto.createHmac("sha256", "demo-secret")
      .update(`${tokenId}|${accountId}|${deviceId}|${amount || ""}|${currency}|${nowTs}|${expiresAt}`)
      .digest("hex"),
  };
  nfcTokens.set(tokenId, token);
  res.status(201).json(token);
});

// ---- Settlements ----
app.get("/api/settlements", (req, res) => {
  res.json({ settlements });
});

// ============================================================================
// WebSocket for live updates
// ============================================================================
io.on("connection", (socket) => {
  console.log("demo client connected:", socket.id);
  socket.emit("welcome", { message: "Connected to KPay Demo Server", time: now() });
});

// ============================================================================
// Start
// ============================================================================
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n===============================================`);
  console.log(`  KPay Demo Server running at http://localhost:${PORT}`);
  console.log(`===============================================\n`);
});
