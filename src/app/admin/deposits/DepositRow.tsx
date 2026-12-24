"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { approveDeposit, rejectDeposit } from "@/lib/admin-actions";

export default function DepositRow({ id }: { id: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState("");

  async function handleApprove() {
    setLoading(true);
    setError(null);
    const res = await approveDeposit(id);
    if (res?.error) setError(res.error);
    setLoading(false);
  }

  async function handleReject() {
    if (!reason.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await rejectDeposit(id, reason);
    if (res?.error) setError(res.error);
    setLoading(false);
  }

  return (
    <div className="mt-4 pt-4 border-t border-slate-100">
      {!showReject ? (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleApprove}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            <Check className="w-4 h-4" />
            {loading ? "Working..." : "Approve"}
          </button>
          <button
            onClick={() => setShowReject(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 px-4 py-2 text-sm font-semibold hover:bg-rose-100 disabled:opacity-50 transition"
          >
            <X className="w-4 h-4" />
            Reject
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for rejection..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
          />
          <div className="flex gap-2">
            <button
              onClick={handleReject}
              disabled={loading}
              className="rounded-lg bg-rose-600 text-white px-4 py-2 text-sm font-semibold hover:bg-rose-700 disabled:opacity-50 transition"
            >
              {loading ? "..." : "Confirm reject"}
            </button>
            <button
              onClick={() => {
                setShowReject(false);
                setReason("");
                setError(null);
              }}
              className="rounded-lg bg-slate-100 text-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-200 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
    </div>
  );
}