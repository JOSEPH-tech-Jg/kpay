// src/pages/CounterCheckout.tsx
// Generates dynamic cart QR & triggers STK/NFC.

import { useState } from "react";
import { QrCode } from "lucide-react";
import { generateNfcToken } from "@kpay/crypto-security";

export function CounterCheckout() {
  const [cartTotal, setCartTotal] = useState("1250");
  const [qrPayload, setQrPayload] = useState<string | null>(null);
  const [nfcToken, setNfcToken] = useState<string | null>(null);

  const generateQR = () => {
    const amount = cartTotal;
    setQrPayload(`KPAY|DYN_${Date.now()}|merchant_1|${amount}|KES`);
  };

  const issueNfc = () => {
    const token = generateNfcToken({
      accountId: "merchant_till_1",
      deviceId: "pos_terminal_1",
      amount: cartTotal,
      currency: "KES",
      secretKey: "dev-nfc-secret",
    });
    setNfcToken(token.tokenId);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Counter Checkout</h1>
        <p className="text-gray-600">Generate cart QR and collect via STK Push, QR, or NFC tap.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow border border-gray-200">
          <h2 className="font-semibold mb-4">Cart Total (KES)</h2>
          <input
            type="number"
            className="w-full border border-gray-300 rounded-lg p-3 text-xl font-bold text-blue-600"
            value={cartTotal}
            onChange={(e) => setCartTotal(e.target.value)}
          />
          <button
            onClick={generateQR}
            className="mt-4 w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700"
          >
            Generate Dynamic QR
          </button>
        </div>

        <div className="bg-white p-6 rounded-xl shadow border border-gray-200">
          <h2 className="font-semibold mb-4">Customer QR</h2>
          {qrPayload ? (
            <div className="flex flex-col items-center gap-3">
              <QrCode size={160} className="text-blue-600" />
              <p className="text-sm text-gray-500">{qrPayload}</p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm italic">Generate QR to display for customer scan</p>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow border border-gray-200">
          <h2 className="font-semibold mb-4">NFC Tap</h2>
          <button
            onClick={issueNfc}
            className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 mb-3"
          >
            Issue NFC Token
          </button>
          {nfcToken && (
            <div className="text-sm bg-gray-50 p-3 rounded break-all font-mono">{nfcToken}</div>
          )}
        </div>
      </div>
    </div>
  );
}
