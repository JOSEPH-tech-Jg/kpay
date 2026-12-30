// src/pages/MiniAppStudio.tsx
// Self-serve portal for merchants to publish Mini-Apps.

import { useState } from "react";

export function MiniAppStudio() {
  const [name, setName] = useState("");
  const [entryUrl, setEntryUrl] = useState("");

  const publish = () => {
    if (!name || !entryUrl) return alert("Fill all fields");
    alert(`Mini-App "${name}" published (sandbox)`);
    setName("");
    setEntryUrl("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mini-App Studio</h1>
        <p className="text-gray-600">Publish Mini-Apps that run inside the KPay consumer app.</p>
      </div>

      <div className="bg-white p-6 rounded-xl shadow border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">App Name</label>
            <input
              className="w-full border border-gray-300 rounded-lg p-3"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Restaurant Ordering"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Entry URL</label>
            <input
              className="w-full border border-gray-300 rounded-lg p-3"
              value={entryUrl}
              onChange={(e) => setEntryUrl(e.target.value)}
              placeholder="https://miniapp.example.com"
            />
          </div>
          <div className="flex items-end">
            <button onClick={publish} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700">
              Publish Mini-App
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow border border-gray-200">
        <h2 className="font-semibold mb-4">Published Mini-Apps</h2>
        <p className="text-sm text-gray-500">No published Mini-Apps yet. Publish your first one above.</p>
      </div>
    </div>
  );
}
