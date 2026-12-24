"use client";

import { useState } from "react";
import { Check, DollarSign, X } from "lucide-react";
import {
  approveWithdrawal,
  markWithdrawalPaid,
  rejectWithdrawal,
} from "@/lib/admin-actions";

export default function WithdrawalRow({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState("");
  const [showPaid, setShowPaid] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState("");

  async function handleApprove() {
    setLoading(true);
    setError(null);
    const res = await approveWithdrawal(id);
    if (res?.error) setError(res.error);
    setLoading(false);
  }

  async function handlePaid() {
    if (!txHash.trim()) {
      setError("Paste the on-chain tx hash to confirm payout.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await markWithdrawalPaid(id, txHash);
    if (res?.error) setError(res.error);
    setLoading(false);
  }

  async function handleReject() {
    if (!reason.trim()) {
      setError("Please enter a reason.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await rejectWithdrawal(id, reason);
    if (res?.error) setError(res.error);
    setLoading(false);
  }

  return (
    <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
      {status === "pending" && !showReject && !showPaid && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleApprove}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            <Check className="w-4 h-4" />
            Approve
          </button>
          <button
            onClick={() => setShowPaid(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-700 disabled:opacity-50 transition"
          >
            <DollarSign className="w-4 h-4" />
            Mark paid (send USDT first)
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
      )}

      {status === "approved" && !showPaid && !showReject && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowPaid(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-700 disabled:opacity-50 transition"
          >
            <DollarSign className="w-4 h-4" />
            Mark paid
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
      )}

      {showPaid && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            Send USDT (BEP20) to the wallet above. Then paste the tx hash here.
          </p>
          <input
            type="text"
            value={txHash}
            onChange={(e) => setTxHash(e.target.value)}
            placeholder="0x... tx hash"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="flex gap-2">
            <button
              onClick={handlePaid}
              disabled={loading}
              className="rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition"
            >
              {loading ? "Saving..." : "Confirm paid"}
            </button>
            <button
              onClick={() => {
                setShowPaid(false);
                setTxHash("");
                setError(null);
              }}
              className="rounded-lg bg-slate-100 text-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-200 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showReject && (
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
              Confirm reject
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

      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}