// ============================================================================
// KPAY MINI-APP SDK — Examples for Kenyan Developers
// These are reference Mini-Apps that run inside the KPay consumer app
// via the @kpay/miniapp-bridge-sdk
// ============================================================================

// -----------------------------------------------------------
// Example 1: Boda-Boda Ride-Hailing Mini-App
// -----------------------------------------------------------
import { MiniAppCheckout, MiniAppAuth, KPayMiniAppBridge } from "@kpay/miniapp-bridge-sdk";

const bridge = new KPayMiniAppBridge({ targetOrigin: "*" });
const checkout = new MiniAppCheckout(bridge);
const auth = new MiniAppAuth(bridge);

const RIDES = [
  { id: "b1", type: "Boda", route: "Westlands → CBD", price: "150", eta: "3 min" },
  { id: "b2", type: "Boda", route: "Kilimani → Junction", price: "200", eta: "5 min" },
  { id: "b3", type: "Boda", route: "CBD → Airport", price: "800", eta: "12 min" },
];

export function BodaApp() {
  const [selected, setSelected] = useState(null);

  const bookRide = async (ride) => {
    try {
      const profile = await auth.getProfile();
      const result = await checkout.pay({
        amount: ride.price,
        currency: "KES",
        reference: `boda_${Date.now()}`,
        description: `Boda ride: ${ride.route}`,
        metadata: { rider: profile.phoneNumber, route: ride.route },
      });
      if (result.ok) {
        alert(`Ride booked! Payment: ${result.paymentId}`);
      } else {
        alert(`Payment failed: ${result.error}`);
      }
    } catch (e) {
      alert("Booking error");
    }
  };

  return (
    <div style={{ padding: 20, fontFamily: "system-ui" }}>
      <h1 style={{ color: "#0ea5e9", fontWeight: "800" }}>🏍️ Boda-Boda Express</h1>
      <p>Book a motorcycle taxi and pay with KPay</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {RIDES.map(ride => (
          <div key={ride.id} style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 12, display: "flex", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontWeight: "700" }}>{ride.type} • {ride.route}</div>
              <div style={{ color: "#6b7280", fontSize: 13 }}>{ride.eta} away</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: "700", color: "#0ea5e9" }}>KES {ride.price}</div>
              <button onClick={() => bookRide(ride)} style={{ background: "#0ea5e9", color: "#fff", border: "none", padding: "6px 12px", borderRadius: 6, cursor: "pointer" }}>Book</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// -----------------------------------------------------------
// Example 2: Mama Mboga Grocery Mini-App
// -----------------------------------------------------------
export function MamaMbogaApp() {
  const [cart, setCart] = useState({});

  const ITEMS = [
    { id: "m1", name: "Sukuma Wiki (1kg)", price: "30" },
    { id: "m2", name: "Tomatoes (1kg)", price: "60" },
    { id: "m3", name: "Onions (1kg)", price: "50" },
    { id: "m4", name: "Potatoes (2kg)", price: "100" },
  ];

  const checkout = async () => {
    const total = Object.entries(cart).reduce((s, [id, q]) => s + Number(ITEMS.find(i => i.id === id)?.price ?? "0") * q, 0);
    const result = await new MiniAppCheckout(bridge).pay({
      amount: total.toString(),
      currency: "KES",
      reference: `groceries_${Date.now()}`,
      description: "Mama Mboga groceries",
    });
    alert(result.ok ? `Order placed: ${result.paymentId}` : `Failed: ${result.error}`);
  };

  return (
    <div style={{ padding: 20, fontFamily: "system-ui" }}>
      <h1 style={{ color: "#10b981", fontWeight: "800" }}>🥬 Mama Mboga</h1>
      <p>Fresh produce from local markets, paid via KPay</p>
      {ITEMS.map(item => (
        <div key={item.id} style={{ borderBottom: "1px solid #f3f4f6", padding: "10px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: "600" }}>{item.name}</div>
            <div style={{ color: "#6b7280", fontSize: 13 }}>KES {item.price}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button onClick={() => setCart(c => ({ ...c, [item.id]: Math.max(0, (c[item.id] ?? 1) - 1 }))} disabled={!(cart[item.id] > 1)} style={{ padding: "4px 8px" }}>-</button>
            <span style={{ minWidth: 20, textAlign: "center" }}>{cart[item.id] ?? 0}</span>
            <button onClick={() => setCart(c => ({ ...c, [item.id]: (c[item.id] ?? 0) + 1 }))} style={{ padding: "4px 8px" }}>+</button>
          </div>
        </div>
      ))}
      <button onClick={checkout} style={{ width: "100%", background: "#10b981", color: "#fff", border: "none", padding: "14px", borderRadius: 8, fontWeight: "700", marginTop: 20 }}>
        Pay with KPay
      </button>
    </div>
  );
}

// -----------------------------------------------------------
// Example 3: Soma School Fees Mini-App
// -----------------------------------------------------------
export function SomaApp() {
  const [schoolFees, setSchoolFees] = useState({ amount: "", studentName: "" });

  const payFees = async () => {
    const result = await new MiniAppCheckout(bridge).pay({
      amount: schoolFees.amount,
      currency: "KES",
      reference: `fees_${Date.now()}`,
      description: `School fees: ${schoolFees.studentName}`,
    });
    alert(result.ok ? `Fees paid: ${result.paymentId}` : `Failed: ${result.error}`);
  };

  return (
    <div style={{ padding: 20, fontFamily: "system-ui" }}>
      <h1 style={{ color: "#4338ca", fontWeight: "800" }}>🎓 Soma Smart Fees</h1>
      <p>Pay school fees directly to Kenyan schools via KPay</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <input placeholder="Student Name" value={schoolFees.studentName} onChange={e => setSchoolFees({ ...schoolFees, studentName: e.target.value })} style={{ padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
        <input type="number" placeholder="Amount (KES)" value={schoolFees.amount} onChange={e => setSchoolFees({ ...schoolFees, amount: e.target.value })} style={{ padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
        <button onClick={payFees} style={{ background: "#4338ca", color: "#fff", border: "none", padding: "12px", borderRadius: 8, fontWeight: "700" }}>Pay Fees</button>
      </div>
    </div>
  );
}

// -----------------------------------------------------------
// How Mini-Apps integrate with KPay host
// -----------------------------------------------------------
/*
1. Developer registers Mini-App via POST /api/miniapps (manifest: appId, name, entryUrl, scopes)
2. Merchant publishes via Mini-App Studio (merchant-pos-web)
3. User opens KPay consumer app → Mini-App container → WebView loads entryUrl
4. @kpay/miniapp-bridge-sdk establishes PostMessage bridge with host
5. User triggers checkout → bridge.call("pay.trigger", { amount, currency, reference })
6. Host validates, initiates payment (STK/QR/NFC), returns result via bridge response
7. KPay ledger posts double-entry journal; webhook confirms settlement
*/
