import { Wallet, TrendingUp, Layers, Activity } from "lucide-react";

export default function AccountBalanceCard({
  account,
}: {
  account: {
    balance: number;
    equity: number;
    margin: number;
    free_margin: number;
    margin_level: number;
    currency: string;
  } | null;
}) {
  if (!account) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-6 text-center">
        <p className="text-sm text-slate-500">
          Live account data not yet received.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-900 text-white p-6 shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Live Account
            </p>
            <p className="text-sm font-semibold">My Oro Trading Account</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-300">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          LIVE
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat
          icon={<Wallet className="w-3.5 h-3.5" />}
          label="Balance"
          value={`${account.balance.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} ${account.currency}`}
          highlight
        />
        <Stat
          icon={<TrendingUp className="w-3.5 h-3.5" />}
          label="Equity"
          value={`${account.equity.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} ${account.currency}`}
        />
        <Stat
          icon={<Layers className="w-3.5 h-3.5" />}
          label="Free Margin"
          value={`${account.free_margin.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} ${account.currency}`}
        />
        <Stat
          icon={<Activity className="w-3.5 h-3.5" />}
          label="Margin Level"
          value={`${account.margin_level.toFixed(2)}%`}
        />
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-3 border ${
        highlight
          ? "bg-emerald-500/10 border-emerald-400/40"
          : "bg-white/5 border-white/10"
      }`}
    >
      <div className="flex items-center gap-1.5 text-xs text-slate-300">
        {icon}
        <span>{label}</span>
      </div>
      <p
        className={`mt-1.5 text-base font-bold ${
          highlight ? "text-emerald-300" : "text-white"
        }`}
      >
        {value}
      </p>
    </div>
  );
}