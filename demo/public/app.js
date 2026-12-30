// ============================================================================
// KPAY SUPER-APP FRONTEND — Alipay for Kenya
// Complete investor test portal: Wallet, Credit Score, Wealth Fund, Bills,
// Mini-Apps, Escrow, QR, STK Push, Green Points, Admin, Merchant
// ============================================================================

const BASE = "";
let currentUserId = "u1";
let currentUser = null;
let socket = null;

// ============================================================================
// INIT
// ============================================================================
async function init() {
  try {
    socket = io();
    socket.on("welcome", (data) => console.log("Connected:", data.message));
    socket.on("wallet:updated", (d) => { if (d.userId === currentUserId) loadWallet(); });
    socket.on("transaction:new", () => { loadWallet(); loadStatement(); });
    socket.on("payment:completed", () => { loadWallet(); loadStatement(); loadSettlements(); });
    socket.on("bill:paid", () => { loadWallet(); loadBills(); });
    socket.on("mpesa:callback", (d) => {
      showToast(`M-Pesa: ${d.resultDesc} (${d.phone})`);
      loadWallet(); loadStatement();
    });

    await login();
    renderApp();
    setInterval(updateClock, 1000);
    showToast("KPay Super-App connected");
  } catch (e) {
    console.error("Init failed", e);
    showToast("App loaded (offline mode)", true);
  }
}

async function login() {
  try {
    const r = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "254700000001", pin: "1234" }),
    });
    const d = await r.json();
    currentUserId = d.userId;
    currentUser = d;
    document.getElementById("userName").textContent = d.name;
    document.getElementById("userPhone").textContent = d.phone;
    document.getElementById("userKyc").textContent = `KYC: ${d.kycLevel}`;
  } catch (e) {
    console.error("Login failed", e);
  }
}

// ============================================================================
// NAVIGATION
// ============================================================================
function showSection(event, sectionId) {
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  document.getElementById(sectionId).classList.add("active");
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  if (event && event.currentTarget) {
    event.currentTarget.classList.add("active");
  }
  updateClock();
}

// ============================================================================
// CLOCK
// ============================================================================
function updateClock() {
  const el = document.getElementById("clock");
  if (el) el.textContent = new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
}

// ============================================================================
// WALLET
// ============================================================================
async function loadWallet() {
  try {
    const r = await fetch(`${BASE}/api/wallet`, { headers: { "x-user-id": currentUserId } });
    const d = await r.json();
    document.getElementById("totalBalance").textContent = formatKes(d.totalBalance);
    const acctHtml = d.accounts.map(a => `
      <div class="acct-pocket">
        <div class="acct-type">${a.type.charAt(0).toUpperCase() + a.type.slice(1)}</div>
        <div class="acct-balance">${formatKes(a.balance)}</div>
        <div class="acct-currency">${a.currency} &bull; ${a.kycLevel}</div>
      </div>
    `).join("");
    document.getElementById("pockets").innerHTML = acctHtml;
  } catch (e) { console.error("loadWallet error", e); }
}

async function doTopup() {
  const amount = document.getElementById("topupAmount").value;
  const rail = document.getElementById("topupRail").value;
  if (!amount) return alert("Enter amount");
  try {
    const r = await fetch(`${BASE}/api/wallet/topup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": currentUserId },
      body: JSON.stringify({ userId: currentUserId, amount, rail }),
    });
    const d = await r.json();
    showToast(`Top-up ${formatKes(amount)} successful via ${rail}`);
    loadWallet();
    document.getElementById("topupAmount").value = "";
  } catch (e) { showToast("Top-up failed", true); }
}

async function doTransfer() {
  const toPhone = document.getElementById("transferPhone").value;
  const amount = document.getElementById("transferAmount").value;
  const desc = document.getElementById("transferDesc").value;
  if (!toPhone || !amount) return alert("Phone and amount required");
  try {
    const r = await fetch(`${BASE}/api/wallet/transfer`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": currentUserId },
      body: JSON.stringify({ fromUserId: currentUserId, toPhone, amount, description: desc }),
    });
    const d = await r.json();
    showToast(`Sent ${formatKes(amount)} to ${toPhone}`);
    loadWallet(); loadStatement();
    document.getElementById("transferPhone").value = "";
    document.getElementById("transferAmount").value = "";
  } catch (e) { showToast("Transfer failed", true); }
}

async function loadStatement() {
  try {
    const r = await fetch(`${BASE}/api/wallet/statement`, { headers: { "x-user-id": currentUserId } });
    const d = await r.json();
    const html = d.transactions.map(t => `
      <tr>
        <td>${new Date(t.createdAt).toLocaleString()}</td>
        <td>${t.reference}</td>
        <td>${t.description}</td>
        <td class="${t.type === 'credit' ? 'text-green' : 'text-red'}">${formatKes(Math.abs(Number(t.amount)))}</td>
        <td><span class="badge ${t.status}">${t.status}</span></td>
      </tr>
    `).join("");
    document.getElementById("statementBody").innerHTML = html;
    document.getElementById("txCount").textContent = d.total;
  } catch (e) { console.error(e); }
}

// ============================================================================
// CREDIT SCORE — Kesha Score
// ============================================================================
async function loadCreditScore() {
  try {
    const r = await fetch(`${BASE}/api/credit/score`, { headers: { "x-user-id": currentUserId } });
    const d = await r.json();
    document.getElementById("creditScore").textContent = d.score;
    document.getElementById("creditLevel").textContent = d.level;
    document.getElementById("creditBadge").className = `badge score-${d.level.toLowerCase()}`;

    const lr = await fetch(`${BASE}/api/credit/loan-offer`, { headers: { "x-user-id": currentUserId } });
    const lo = await lr.json();
    document.getElementById("maxLoan").textContent = formatKes(lo.maxLoanOffer);
    document.getElementById("loanRate").textContent = lo.interestRate;
  } catch (e) { console.error(e); }
}

// ============================================================================
// WEALTH FUND — Kesha Fund
// ============================================================================
async function loadWealth() {
  try {
    const r = await fetch(`${BASE}/api/wealth/fund`, { headers: { "x-user-id": currentUserId } });
    const d = await r.json();
    document.getElementById("fundUnits").textContent = (d.units || 0).toFixed(2);
    document.getElementById("fundValue").textContent = formatKes(d.totalValue || 0);
    document.getElementById("fundYield").textContent = (d.dailyYield || 0).toFixed(2);
    document.getElementById("fundReturn").textContent = (d.annualizedReturn || 9.2) + "%";
  } catch (e) { console.error(e); }
}

async function doInvest() {
  const amount = document.getElementById("investAmount").value;
  if (!amount) return alert("Enter amount");
  try {
    await fetch(`${BASE}/api/wealth/invest`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": currentUserId },
      body: JSON.stringify({ userId: currentUserId, amount }),
    });
    showToast(`Invested ${formatKes(amount)} into Kesha Fund`);
    loadWealth(); loadWallet();
    document.getElementById("investAmount").value = "";
  } catch (e) { showToast("Investment failed", true); }
}

// ============================================================================
// BILLS
// ============================================================================
async function loadBills() {
  try {
    const r = await fetch(`${BASE}/api/bills`, { headers: { "x-user-id": currentUserId } });
    const d = await r.json();
    const html = d.bills.map(b => `
      <tr>
        <td>${b.provider}</td>
        <td>${b.type}</td>
        <td>${formatKes(b.amount)}</td>
        <td>${b.dueDate}</td>
        <td><span class="badge ${b.status}">${b.status}</span></td>
        <td>${b.status === "unpaid" ? `<button class="btn-small" onclick="payBill('${b.id}')">Pay</button>` : "—"}</td>
      </tr>
    `).join("");
    document.getElementById("billsBody").innerHTML = html;
  } catch (e) { console.error(e); }
}

async function payBill(billId) {
  try {
    await fetch(`${BASE}/api/bills/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": currentUserId },
      body: JSON.stringify({ billId, userId: currentUserId }),
    });
    showToast("Bill paid successfully");
    loadBills(); loadWallet(); loadStatement();
  } catch (e) { showToast("Bill payment failed", true); }
}

// ============================================================================
// QR
// ============================================================================
async function genQr() {
  const amount = document.getElementById("qrAmount").value;
  try {
    const r = await fetch(`${BASE}/api/checkout/qr`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, merchantId: currentUserId }),
    });
    const d = await r.json();
    document.getElementById("qrPayload").textContent = d.payload;
    document.getElementById("qrId").textContent = d.qrId;
    document.getElementById("qrAmountDisplay").textContent = formatKes(d.amount);
    document.getElementById("qrResult").classList.remove("hidden");
  } catch (e) { showToast("QR generation failed", true); }
}

async function doStk() {
  const phone = document.getElementById("stkPhone").value;
  const amount = document.getElementById("stkAmount").value;
  if (!phone || !amount) return alert("Phone and amount required");
  try {
    await fetch(`${BASE}/api/checkout/stk`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, amount }),
    });
    showToast(`STK Push sent to ${phone} — callback in 3 seconds`);
  } catch (e) { showToast("STK Push failed", true); }
}

// ============================================================================
// MINI-APPS
// ============================================================================
async function loadMiniApps() {
  try {
    const r = await fetch(`${BASE}/api/miniapps`);
    const d = await r.json();
    const html = d.miniapps.map(ma => `
      <div class="miniapp-card">
        <div class="miniapp-icon ${ma.category}">${ma.category.charAt(0).toUpperCase()}</div>
        <div class="miniapp-info">
          <div class="miniapp-name">${ma.name}</div>
          <div class="miniapp-cat">${ma.category} &bull; ${ma.rating} &#9733;</div>
        </div>
        <div class="miniapp-action">
          <button class="btn-small" onclick="installMiniApp('${ma.appId}')">Open</button>
        </div>
      </div>
    `).join("");
    document.getElementById("miniAppsList").innerHTML = html;
  } catch (e) { console.error(e); }
}

async function installMiniApp(appId) {
  try {
    await fetch(`${BASE}/api/miniapps/install`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": currentUserId },
      body: JSON.stringify({ userId: currentUserId, appId }),
    });
    showToast("Mini-App opened (sandbox mode)");
  } catch (e) { showToast("Failed to open mini-app", true); }
}

// ============================================================================
// ESCROW
// ============================================================================
async function loadEscrow() {
  try {
    const r = await fetch(`${BASE}/api/escrow`, { headers: { "x-user-id": currentUserId } });
    const d = await r.json();
    const html = d.deals.map(e => `
      <tr>
        <td>${e.description}</td>
        <td>${formatKes(e.amount)}</td>
        <td>${new Date(e.createdAt).toLocaleDateString()}</td>
        <td><span class="badge ${e.status}">${e.status}</span></td>
        <td>${e.status === "held" ? `<button class="btn-small" onclick="releaseEscrow('${e.id}')">Release</button>` : "—"}</td>
      </tr>
    `).join("");
    document.getElementById("escrowBody").innerHTML = html;
  } catch (e) { console.error(e); }
}

async function createEscrow() {
  const amount = document.getElementById("escrowAmount").value;
  const desc = document.getElementById("escrowDesc").value;
  if (!amount || !desc) return alert("Amount and description required");
  try {
    await fetch(`${BASE}/api/escrow/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": currentUserId },
      body: JSON.stringify({ buyerId: currentUserId, amount, description: desc }),
    });
    showToast("Escrow created — funds held");
    loadEscrow();
    document.getElementById("escrowAmount").value = "";
    document.getElementById("escrowDesc").value = "";
  } catch (e) { showToast("Escrow creation failed", true); }
}

async function releaseEscrow(dealId) {
  try {
    await fetch(`${BASE}/api/escrow/release`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": currentUserId },
      body: JSON.stringify({ dealId, buyerId: currentUserId }),
    });
    showToast("Escrow released to seller");
    loadEscrow();
  } catch (e) { showToast("Release failed", true); }
}

// ============================================================================
// GREEN POINTS
// ============================================================================
async function loadGreen() {
  try {
    const r = await fetch(`${BASE}/api/green`, { headers: { "x-user-id": currentUserId } });
    const d = await r.json();
    document.getElementById("greenPoints").textContent = d.points || 0;
    document.getElementById("greenTrees").textContent = d.treesPlanted || 0;
    document.getElementById("greenCarbon").textContent = d.carbonSaved || "0kg CO2";
  } catch (e) { console.error(e); }
}

// ============================================================================
// SETTLEMENTS
// ============================================================================
async function loadSettlements() {
  try {
    const r = await fetch(`${BASE}/api/settlements`);
    const d = await r.json();
    const html = d.settlements.map(s => `
      <tr>
        <td>${s.time}</td>
        <td>${s.rail}</td>
        <td>${s.customer}</td>
        <td>${s.amount}</td>
        <td><span class="badge ${s.status}">${s.status}</span></td>
      </tr>
    `).join("");
    document.getElementById("settlementsBody").innerHTML = html;
  } catch (e) { console.error(e); }
}

// ============================================================================
// ADMIN
// ============================================================================
async function loadAdmin() {
  try {
    const r = await fetch(`${BASE}/api/admin/overview`);
    const d = await r.json();
    document.getElementById("adminUsers").textContent = d.totalUsers;
    document.getElementById("adminTxns").textContent = d.totalTransactions;
    document.getElementById("adminVolume").textContent = formatKes(d.totalVolume);
    document.getElementById("adminUptime").textContent = Math.floor(d.uptime) + "s";
  } catch (e) { console.error(e); }
}

// ============================================================================
// UTILITIES
// ============================================================================
function formatKes(n) {
  return Number(n).toLocaleString("en-KE", { style: "currency", currency: "KES", minimumFractionDigits: 2 });
}

function showToast(msg, isError) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.className = "toast " + (isError ? "error" : "");
  t.classList.remove("hidden");
  setTimeout(() => { t.classList.add("hidden"); }, 3000);
}

// Auto-load all data when a section becomes visible
function renderApp() {
  loadWallet();
  loadCreditScore();
  loadWealth();
  loadBills();
  loadMiniApps();
  loadEscrow();
  loadGreen();
  loadSettlements();
  loadAdmin();
  loadStatement();
}

init();
