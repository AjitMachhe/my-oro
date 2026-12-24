"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { saveQR } from "@/lib/admin-actions";

export default function QRForm() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const res = await saveQR(formData);
    if (res?.error) setError(res.error);
    if (res?.success) setSuccess(res.success);
    setLoading(false);
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-6">
      <h2 className="font-semibold text-slate-900 mb-4">Update QR / wallet</h2>
      <form action={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">Network</label>
          <input
            name="network"
            type="text"
            defaultValue="BEP20"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            BEP20 wallet address
          </label>
          <input
            name="wallet_address"
            type="text"
            required
            placeholder="0x..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            QR image URL
          </label>
          <input
            name="qr_image_url"
            type="url"
            required
            placeholder="https://..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <p className="text-xs text-slate-500 mt-1">
            Tip: you can use a QR generator URL like{" "}
            <span className="font-mono">
              https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=YOUR_ADDRESS
            </span>
            . Or upload your QR somewhere and paste the URL.
          </p>
        </div>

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
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition"
        >
          <Save className="w-4 h-4" />
          {loading ? "Saving..." : "Update QR"}
        </button>
      </form>
    </div>
  );
}