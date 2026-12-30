// src/App.tsx
// Merchant POS dashboard: counter checkout, live settlements, miniapp studio, tax.

import { useState } from "react";
import { CounterCheckout } from "./pages/CounterCheckout";
import { LiveSettlements } from "./pages/LiveSettlements";
import { MiniAppStudio } from "./pages/MiniAppStudio";
import { ComplianceTax } from "./pages/ComplianceTax";

export type Tab = "checkout" | "settlements" | "studio" | "tax";

export default function App() {
  const [tab, setTab] = useState<Tab>("checkout");

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-blue-600 text-white px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="text-xl font-bold flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-400 animate-pulse"></span>
            KPay Merchant POS
          </div>
          <div className="flex gap-4">
            {[["checkout", "Checkout"], ["settlements", "Settlements"], ["studio", "Mini-Apps"], ["tax", "eTIMS Tax"]] as const].forEach(
              ([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTab(key as Tab)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                    tab === key ? "bg-white/20 underline" : "hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ),
            )
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-6">
        {tab === "checkout" && <CounterCheckout />}
        {tab === "settlements" && <LiveSettlements />}
        {tab === "studio" && <MiniAppStudio />}
        {tab === "tax" && <ComplianceTax />}
      </div>
    </div>
  );
}
