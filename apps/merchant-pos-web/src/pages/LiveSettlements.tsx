// src/pages/LiveSettlements.tsx
// Real-time unified feed (M-Pesa + Airtel + QR + Bank).

export function LiveSettlements() {
  const settlements = [
    { id: "1", rail: "M-Pesa", customer: "2547XXXXXXXX", amount: "2,500.00", status: "completed", time: "10:32 AM" },
    { id: "2", rail: "Airtel Money", customer: "2547XXXXXXXX", amount: "1,150.00", status: "completed", time: "10:28 AM" },
    { id: "3", rail: "QR (EMVCo)", customer: "Walk-in", amount: "5,000.00", status: "completed", time: "10:15 AM" },
    { id: "4", rail: "PesaLink", customer: "KCB Bank", amount: "10,000.00", status: "pending", time: "10:10 AM" },
    { id: "5", rail: "M-Pesa", customer: "2547XXXXXXXX", amount: "750.00", status: "failed", time: "09:55 AM" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Live Settlements</h1>
        <p className="text-gray-600">Real-time unified feed across M-Pesa, Airtel, QR, and bank rails.</p>
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-sm font-semibold text-gray-600">Time</th>
              <th className="px-6 py-3 text-sm font-semibold text-gray-600">Rail</th>
              <th className="px-6 py-3 text-sm font-semibold text-gray-600">Customer</th>
              <th className="px-6 py-3 text-sm font-semibold text-gray-600 text-right">Amount (KES)</th>
              <th className="px-6 py-3 text-sm font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {settlements.map((s) => (
              <tr key={s.id}>
                <td className="px-6 py-4 text-sm text-gray-700">{s.time}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{s.rail}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{s.customer}</td>
                <td className="px-6 py-4 text-sm font-medium text-gray-900 text-right">{s.amount}</td>
                <td className="px-6 py-4 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    s.status === "completed"
                      ? "bg-green-100 text-green-700"
                      : s.status === "pending"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-red-100 text-red-700"
                  }`}>
                    {s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
