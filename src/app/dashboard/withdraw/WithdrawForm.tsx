"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { createWithdrawal } from "@/lib/dashboard-actions";
import Link from "next/link";

export default function WithdrawForm({
  available,
  savedWallet,
}: {
  available: number;
  savedWallet: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const res = await createWithdrawal(formData);
    if (res?.error) setError(res.error);
    if (res?.success) setSuccess(res.success);
    setLoading(false);
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-6">
      {!savedWallet && (
        <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
          You need a BEP20 wallet on your profile before you can withdraw.{" "}
          <Link href="/dashboard/profile" className="underline font-semibold">
            Add it here
          </Link>
          .
        </div>
      )}

      <form action={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">Amount (USDT)</label>
          <input
            name="amount"
            type="number"
            min={1}
            step="0.01"
            max={available}
            required
            placeholder="0.00"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            BEP20 wallet address (saved on your profile)
          </label>
          <input
            name="wallet_address"
            type="text"
            defaultValue={savedWallet}
            required
            readOnly
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-700 cursor-not-allowed"
          />
          <p className="text-xs text-slate-500 mt-1">
            Change it in{" "}
            <Link href="/dashboard/profile" className="text-indigo-600 hover:underline">
              Profile
            </Link>
            .
          </p>
        </div>

        <label className="flex items-start gap-2 text-xs text-slate-600">
          <input type="checkbox" required className="mt-0.5" />
          <span>
            I understand withdrawals are paid Friday end of day in USDT (BEP20) and that
            My Oro is not responsible for losses.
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
          disabled={loading || !savedWallet}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 text-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-700 disabled:opacity-50 transition"
        >
          <ArrowUpRight className="w-4 h-4" />
          {loading ? "Submitting..." : "Request withdrawal"}
        </button>
      </form>
    </div>
  );
}