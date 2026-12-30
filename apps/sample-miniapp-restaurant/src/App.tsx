// src/App.tsx
// Reference Mini-App: scan table QR -> order -> 1-tap pay.
// Built with @kpay/miniapp-bridge-sdk.

import { useState } from "react";
import { MiniAppCheckout, MiniAppAuth } from "@kpay/miniapp-bridge-sdk";
import { KPayMiniAppBridge } from "@kpay/miniapp-bridge-sdk";

const bridge = new KPayMiniAppBridge({ targetOrigin: "*" });
const checkout = new MiniAppCheckout(bridge);
const auth = new MiniAppAuth(bridge);

const MENU = [
  { id: "1", name: "Nyama Choma", price: "1200" },
  { id: "2", name: "Ugali & Sukuma Wiki", price: "250" },
  { id: "3", name: "Samosa (3 pcs)", price: "150" },
  { id: "4", name: "Soda", price: "80" },
];

export default function App() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [profile, setProfile] = useState<{ phoneNumber?: string; fullName?: string } | null>(null);

  const total = Object.entries(cart).reduce(
    (acc, [id, qty]) => acc + Number(MENU.find((m) => m.id === id)?.price ?? "0") * qty,
    0,
  );

  const add = (id: string) =>
    setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
  const remove = (id: string) =>
    setCart((c) => {
      const next = { ...c };
      if (next[id]! > 1) next[id] = next[id]! - 1;
      else delete next[id];
      return next;
    });

  const loadProfile = async () => {
    try {
      const p = await auth.getProfile();
      setProfile(p);
    } catch (e) {
      console.error("profile load failed", e);
    }
  };

  const pay = async () => {
    if (Object.keys(cart).length === 0) return alert("Cart is empty");
    try {
      const result = await checkout.pay({
        amount: total.toString(),
        currency: "KES",
        reference: `order_${Date.now()}`,
        description: "Restaurant order",
      });
      if (result.ok) alert(`Payment initiated: ${result.paymentId}`);
      else alert(`Payment failed: ${result.error}`);
    } catch (e) {
      alert("Payment error");
    }
  };

  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif", maxWidth: 420, margin: "0 auto" }}>
      <h1 style={{ color: "#0ea5e9", fontWeight: "800" }}>🍽️ KPay Restaurant Mini-App</h1>
      <p style={{ color: "#6b7280", marginBottom: 16 }}>Scan table QR → order → 1-tap pay</p>

      <button onClick={loadProfile} style={{ marginBottom: 16, padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: 6, background: "#fff", cursor: "pointer" }}>
        Load My Profile
      </button>
      {profile && (
        <p style={{ marginBottom: 16, color: "#374151", fontSize: 14 }}>
          {profile.fullName ?? "Customer"} • {profile.phoneNumber}
        </p>
      )}

      <h2 style={{ fontSize: 16, fontWeight: "700", marginBottom: 10 }}>Menu</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
        {MENU.map((item) => {
          const qty = cart[item.id] ?? 0;
          return (
            <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f3f4f6", padding: "8px 0" }}>
              <div>
                <div style={{ fontWeight: "600" }}>{item.name}</div>
                <div style={{ color: "#6b7280", fontSize: 13 }}>KES {item.price}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button onClick={() => remove(item.id)} disabled={qty === 0} style={{ padding: "2px 8px" }}>-</button>
                <span style={{ minWidth: 20, textAlign: "center", fontWeight: "600" }}>{qty}</span>
                <button onClick={() => add(item.id)} style={{ padding: "2px 8px" }}>+</button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "700", marginBottom: 12 }}>
          <span>Total</span>
          <span style={{ color: "#0ea5e9" }}>KES {total.toLocaleString()}</span>
        </div>
        <button
          onClick={pay}
          disabled={Object.keys(cart).length === 0}
          style={{ width: "100%", background: "#0ea5e9", color: "#fff", border: "none", padding: "14px", borderRadius: 8, fontWeight: "700", fontSize: 16, cursor: "pointer", opacity: Object.keys(cart).length === 0 ? 0.5 : 1 }}
        >
          Pay with KPay (1-tap)
        </button>
      </div>
    </div>
  );
}
