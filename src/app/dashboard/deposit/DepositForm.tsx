"use client";

import { useState } from "react";
import { UploadCloud } from "lucide-react";
import { uploadDeposit } from "@/lib/dashboard-actions";

export default function DepositForm() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const res = await uploadDeposit(formData);
    if (res?.error) setError(res.error);
    if (res?.success) setSuccess(res.success);
    setLoading(false);
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-6">
      <h2 className="font-semibold text-slate-900 mb-4">Submit payment proof</h2>

      <form action={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Amount (USDT) — minimum 100, multiples of 100
          </label>
          <input
            name="amount"
            type="number"
            min={100}
            step={100}
            required
            placeholder="100"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Transaction hash (optional)
          </label>
          <input
            name="tx_hash"
            type="text"
            placeholder="0x..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Payment screenshot
          </label>
          <input
            name="screenshot"
            type="file"
            accept="image/*"
            required
            className="mt-1 w-full text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-indigo-700 file:font-semibold hover:file:bg-indigo-100"
          />
        </div>

        <label className="flex items-start gap-2 text-xs text-slate-600">
          <input type="checkbox" required className="mt-0.5" />
          <span>
            I understand trading involves risk, My Oro is not responsible for any trading
            losses, and I only invest what I can afford to lose.
          </span>
        </label>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition"
        >
          <UploadCloud className="w-4 h-4" />
          {loading ? "Uploading..." : "Submit deposit"}
        </button>
      </form>
    </div>
  );
}