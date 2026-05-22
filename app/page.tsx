"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const TRADES = [
  "General Contractor",
  "Plumber",
  "Electrician",
  "HVAC",
  "Roofer",
  "Painter",
  "Landscaper",
  "Handyman",
  "Carpenter",
  "Flooring",
  "Other",
];

export default function Home() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", city: "", trade: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.city || !form.trade) {
      setError("Please fill out all fields.");
      return;
    }
    setError("");
    setLoading(true);
    const params = new URLSearchParams(form);
    router.push(`/results?${params.toString()}`);
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-lg">
        <div className="mb-10 text-center">
          <div className="inline-block bg-orange-500 text-white text-xs font-semibold px-3 py-1 rounded-full mb-4 tracking-wide uppercase">
            Free — No signup required
          </div>
          <h1 className="text-4xl font-bold mb-3 leading-tight">
            How does your contracting business look online?
          </h1>
          <p className="text-gray-400 text-lg">
            Get an instant score and see exactly what to fix to win more jobs from Google.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-gray-900 rounded-2xl p-8 flex flex-col gap-5 shadow-xl border border-gray-800"
        >
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Business name
            </label>
            <input
              type="text"
              placeholder="e.g. Mike's Plumbing"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              City
            </label>
            <input
              type="text"
              placeholder="e.g. Austin, TX"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Trade
            </label>
            <select
              value={form.trade}
              onChange={(e) => setForm({ ...form, trade: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="">Select your trade</option>
              {TRADES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition-colors text-lg mt-1"
          >
            {loading ? "Checking..." : "Check my presence"}
          </button>
        </form>

        <p className="text-center text-gray-600 text-sm mt-6">
          Takes about 10 seconds. No email required.
        </p>
      </div>
    </main>
  );
}
