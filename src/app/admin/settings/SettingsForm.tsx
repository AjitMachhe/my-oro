"use client";

import { useState } from "react";
import { Save, Share2 } from "lucide-react";
import { saveSiteSettings, saveReferralSettings } from "@/lib/admin-actions";

type Initial = {
  show_symbol: boolean;
  show_time: boolean;
  show_type: boolean;
  show_volume: boolean;
  show_prices: boolean;
  show_sl: boolean;
  show_tp: boolean;
  show_close_price: boolean;
  show_profit: boolean;
  show_ticket: boolean;
  test_mode: boolean;
  disclaimer_text: string;
};

type Referral = {
  profit_share_pct: number;
  is_active: boolean;
};

export default function SettingsForm({
  initial,
  referral,
}: {
  initial: Initial;
  referral: Referral;
}) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [toggles, setToggles] = useState({
    show_symbol: initial.show_symbol,
    show_time: initial.show_time,
    show_type: initial.show_type,
    show_volume: initial.show_volume,
    show_prices: initial.show_prices,
    show_sl: initial.show_sl,
    show_tp: initial.show_tp,
    show_close_price: initial.show_close_price,
    show_profit: initial.show_profit,
    show_ticket: initial.show_ticket,
    test_mode: initial.test_mode,
  });

  const [refPct, setRefPct] = useState(referral.profit_share_pct);
  const [refActive, setRefActive] = useState(referral.is_active);
  const [refLoading, setRefLoading] = useState(false);
  const [refError, setRefError] = useState<string | null>(null);
  const [refSuccess, setRefSuccess] = useState<string | null>(null);

  function flip(key: keyof typeof toggles) {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const res = await saveSiteSettings(formData);
    if (res?.error) setError(res.error);
    if (res?.success) setSuccess(res.success);
    setLoading(false);
  }

  async function handleReferral() {
    setRefLoading(true);
    setRefError(null);
    setRefSuccess(null);
    const fd = new FormData();
    fd.set("profit_share_pct", String(refPct));
    if (refActive) fd.set("is_active", "on");
    const res = await saveReferralSettings(fd);
    if (res?.error) setRefError(res.error);
    if (res?.success) setRefSuccess(res.success);
    setRefLoading(false);
  }

  return (
    <div className="space-y-6">
      <form action={handleSubmit} className="space-y-6">
        {(Object.keys(toggles) as Array<keyof typeof toggles>).map((k) => (
          <input key={k} type="hidden" name={k} value={toggles[k] ? "on" : ""} />
        ))}

        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-1">
            Public home page trade columns
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Choose which MT5 columns are visible in the public &ldquo;Recent Trades&rdquo; table.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ToggleRow label="Symbol" description="e.g. XAUUSD, EURUSD" checked={toggles.show_symbol} onChange={() => flip("show_symbol")} />
            <ToggleRow label="Time" description="Open time (IST)" checked={toggles.show_time} onChange={() => flip("show_time")} />
            <ToggleRow label="Type" description="Buy / Sell" checked={toggles.show_type} onChange={() => flip("show_type")} />
            <ToggleRow label="Volume" description="Lot size" checked={toggles.show_volume} onChange={() => flip("show_volume")} />
            <ToggleRow label="Price (Open)" description="Entry price" checked={toggles.show_prices} onChange={() => flip("show_prices")} />
            <ToggleRow label="S / L" description="Stop Loss" checked={toggles.show_sl} onChange={() => flip("show_sl")} />
            <ToggleRow label="T / P" description="Take Profit" checked={toggles.show_tp} onChange={() => flip("show_tp")} />
            <ToggleRow label="Price (Close)" description="Exit price" checked={toggles.show_close_price} onChange={() => flip("show_close_price")} />
            <ToggleRow label="Profit" description="PnL of the trade" checked={toggles.show_profit} onChange={() => flip("show_profit")} />
            <ToggleRow label="Ticket number" description="Trade ticket #" checked={toggles.show_ticket} onChange={() => flip("show_ticket")} />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-5">Safety</h2>
          <ToggleRow
            label="Test Mode"
            description="Pause real money flows — toggle off right before going live."
            checked={toggles.test_mode}
            onChange={() => flip("test_mode")}
          />
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-1">Risk disclaimer</h2>
          <p className="text-xs text-slate-500 mb-3">
            Shown in the sticky red banner at the top of every page.
          </p>
          <textarea
            name="disclaimer_text"
            rows={4}
            defaultValue={initial.disclaimer_text}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>
        )}
        {success && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">{success}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition"
        >
          <Save className="w-4 h-4" />
          {loading ? "Saving..." : "Save settings"}
        </button>
      </form>

      {/* Referral settings — separate form */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-1">
          <Share2 className="w-4 h-4 text-indigo-600" />
          <h2 className="font-semibold text-slate-900">Referral</h2>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          % of a referred user&apos;s profit deducted from their share and credited to the referrer.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Referral % of referred user&apos;s profit
            </label>
            <input
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={refPct}
              onChange={(e) => setRefPct(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex items-end">
            <ToggleRow
              label="Referral active"
              description="Turn off to disable referral payouts"
              checked={refActive}
              onChange={() => setRefActive((v) => !v)}
            />
          </div>
        </div>

        {refError && <p className="mt-3 text-sm text-rose-600">{refError}</p>}
        {refSuccess && <p className="mt-3 text-sm text-emerald-600">{refSuccess}</p>}

        <button
          type="button"
          onClick={handleReferral}
          disabled={refLoading}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition"
        >
          <Save className="w-4 h-4" />
          {refLoading ? "Saving..." : "Save referral"}
        </button>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
      <div>
        <p className="text-sm font-medium text-slate-800">{label}</p>
        {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
          checked ? "bg-emerald-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}