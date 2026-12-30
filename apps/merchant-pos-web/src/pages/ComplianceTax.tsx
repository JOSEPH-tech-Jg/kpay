// src/pages/ComplianceTax.tsx
// Automated eTIMS receipts & CSV/accounting exports.

import { useState } from "react";

export function ComplianceTax() {
  const [invoiceNo, setInvoiceNo] = useState("INV-0001");
  const [total, setTotal] = useState("10000");

  const generate = () => {
    const vat = (Number(total) * 0.16).toFixed(2);
    alert(`eTIMS receipt generated for ${invoiceNo}\nTotal: KES ${total}\nVAT (16%): KES ${vat}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Compliance & eTIMS Tax</h1>
        <p className="text-gray-600">Automated KRA eTIMS digital tax receipts and CSV/accounting exports.</p>
      </div>

      <div className="bg-white p-6 rounded-xl shadow border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Invoice Number</label>
            <input
              className="w-full border border-gray-300 rounded-lg p-3"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Total (KES)</label>
            <input
              className="w-full border border-gray-300 rounded-lg p-3"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              type="number"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={generate}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700"
            >
              Generate eTIMS Receipt
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow border border-gray-200">
        <h2 className="font-semibold mb-4">Accounting Export</h2>
        <button className="bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-semibold hover:bg-gray-200">
          Download CSV (LIFO / daily summary)
        </button>
      </div>
    </div>
  );
}
