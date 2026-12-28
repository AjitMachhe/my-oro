"use client";

import { useState } from "react";
import { CalendarCheck, Play, Lock } from "lucide-react";
import {
  addMondayDeposits,
  previewSettlement,
  settleFriday,
} from "@/lib/admin-actions";

type Cycle = {
  id: string;
  week_start: string;
  week_end: string;
  status: string;
  total_pool: number;
  total_profit: number;
  operator_share: number;
  users_share: number;
  profit_pct: number;
};

type Preview = {
  cycleId: string;
  weekStart: string;
  weekEnd: string;
  totalPool: number;
  totalProfit: number;
  profitPct: number;
  operatorShare: number;
  usersShare: number;
  perUser: {
    user_id: string;
    principal: number;
    before_balance: number;
    new_balance: number;
    profit: number;
  }[];
};

export default function CycleCard({ cycle }: { cycle: Cycle }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  async function handleMonday() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const res = await addMondayDeposits(cycle.id);
    if (res?.error) setError(res.error);
    if (res?.success) setSuccess(res.success);
    setLoading(false);
  }

  async function handlePreview() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const res = await previewSettlement(cycle.id);
    if (res?.error) setError(res.error);
    if (res?.preview) setPreview(res.preview as Preview);
    setLoading(false);
  }

  async function handleSettle() {
    if (!confirm("Settle this cycle? This updates every user's balance permanently."))
      return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    const res = await settleFriday(cycle.id);
    if (res?.error) setError(res.error);
    if (res?.success) {
      setSuccess(res.success);
      setPreview(null);
    }
    setLoading(false);
  }

  const isSettled = cycle.status === "settled";

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="font-bold text-slate-900">
            {cycle.week_start} → {cycle.week_end}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Pool: ${Number(cycle.total_pool || 0).toFixed(2)} · Profit:{" "}
            ${Number(cycle.total_profit || 0).toFixed(2)} ·{" "}
            {Number(cycle.profit_pct || 0).toFixed(2)}%
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold capitalize ${
            cycle.status === "settled"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : cycle.status === "trading"
              ? "bg-indigo-50 text-indigo-700 border-indigo-200"
              : "bg-amber-50 text-amber-700 border-amber-200"
          }`}
        >
          {cycle.status}
        </span>
      </div>

      {!isSettled && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={handleMonday}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            <CalendarCheck className="w-4 h-4" />
            Add Monday deposits
          </button>
          <button
            onClick={handlePreview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 px-4 py-2 text-sm font-semibold hover:bg-amber-100 disabled:opacity-50 transition"
          >
            <Play className="w-4 h-4" />
            Preview Friday settlement
          </button>
          {preview && (
            <button
              onClick={handleSettle}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition"
            >
              <Lock className="w-4 h-4" />
              Confirm settle
            </button>
          )}
        </div>
      )}

      {preview && (
        <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4">
          <p className="text-xs uppercase font-semibold text-slate-500 mb-3">
            Settlement preview (not yet applied)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">Pool</p>
              <p className="font-bold">${preview.totalPool.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Profit</p>
              <p
                className={`font-bold ${
                  preview.totalProfit > 0 ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                ${preview.totalProfit.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Operator 70%</p>
              <p className="font-bold">${preview.operatorShare.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Users 30% / loss</p>
              <p className="font-bold">${preview.usersShare.toFixed(2)}</p>
            </div>
          </div>

          <div className="mt-4 text-xs text-slate-600">
            <p className="font-semibold mb-1">Per-user changes:</p>
            <ul className="space-y-1">
              {preview.perUser.map((u) => (
                <li key={u.user_id} className="flex justify-between">
                  <span className="font-mono text-[10px]">{u.user_id.slice(0, 8)}…</span>
                  <span>
                    ${u.before_balance.toFixed(2)} →{" "}
                    <b className={u.profit > 0 ? "text-emerald-600" : "text-rose-600"}>
                      ${u.new_balance.toFixed(2)}
                    </b>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
      {success && <p className="mt-3 text-xs text-emerald-600">{success}</p>}
    </div>
  );
}