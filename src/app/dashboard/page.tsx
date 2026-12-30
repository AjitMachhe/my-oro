import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  TrendingUp,
  Coins,
  Clock,
} from "lucide-react";
import { requireUser } from "@/lib/auth/role";

export default async function DashboardOverview() {
  const res = await requireUser();
  if (!res) return null;
  const { supabase, user, profile } = res;

  // Latest balance row
  const { data: balances } = await supabase
    .from("user_balances")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1);

  const latest = balances?.[0];

  // Sum of all-time profit across cycles
  const { data: allBalances } = await supabase
    .from("user_balances")
    .select("profit_share, principal")
    .eq("user_id", user.id);

  const totalDeposited =
    (allBalances || []).reduce((s, b) => s + Number(b.principal || 0), 0) || 0;

  const totalProfit = (allBalances || []).reduce(
    (s, b) => s + Number(b.profit_share || 0),
    0
  );

  const withdrawable = Number(latest?.balance || 0);

  // Recent deposits / withdrawals
  const { data: deposits } = await supabase
    .from("deposits")
    .select("id, amount, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: withdrawals } = await supabase
    .from("withdrawals")
    .select("id, amount, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Welcome, {profile?.full_name || user.email}
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Your investment overview. Updated every morning.
        </p>
      </div>

      {/* Investor Summary — 3 big cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Deposited */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">
              Deposited
            </p>
            <Coins className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            ${totalDeposited.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Your total USDT deposited
          </p>
        </div>

        {/* Total Profit */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">
              Total Profit
            </p>
            {totalProfit >= 0 ? (
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
            ) : (
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
            )}
          </div>
          <p
            className={`mt-2 text-3xl font-extrabold ${
              totalProfit > 0
                ? "text-emerald-600"
                : totalProfit < 0
                ? "text-rose-600"
                : "text-slate-900"
            }`}
          >
            {totalProfit > 0 ? "+" : ""}${totalProfit.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Profit earned across cycles
          </p>
        </div>

        {/* Withdrawable */}
        <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-500 text-white p-5 shadow-lg shadow-indigo-200">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-indigo-100 font-semibold">
              Withdrawable
            </p>
            <Wallet className="w-4 h-4 text-indigo-200" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">${withdrawable.toFixed(2)}</p>
          <p className="mt-1 text-xs text-indigo-100">
            Available to withdraw Friday
          </p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/dashboard/deposit"
          className="group rounded-2xl bg-white border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900">Deposit USDT</span>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition" />
          </div>
          <p className="text-xs text-slate-500 mt-1">Add to your trading pool</p>
        </Link>

        <Link
          href="/dashboard/withdraw"
          className="group rounded-2xl bg-white border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900">Request withdrawal</span>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition" />
          </div>
          <p className="text-xs text-slate-500 mt-1">Paid Friday end of day (IST)</p>
        </Link>

        <Link
          href="/dashboard/profile"
          className="group rounded-2xl bg-white border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900">Profile & wallet</span>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition" />
          </div>
          <p className="text-xs text-slate-500 mt-1">Set your BEP20 wallet</p>
        </Link>
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900">Recent deposits</h2>
            <Link
              href="/dashboard/history"
              className="text-xs text-indigo-600 font-medium hover:underline"
            >
              View all
            </Link>
          </div>
          {!deposits || deposits.length === 0 ? (
            <p className="text-sm text-slate-400">No deposits yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {deposits.map((d) => (
                <li key={d.id} className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">
                    ${Number(d.amount).toFixed(2)}
                  </span>
                  <StatusBadge status={d.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900">Recent withdrawals</h2>
            <Link
              href="/dashboard/history"
              className="text-xs text-indigo-600 font-medium hover:underline"
            >
              View all
            </Link>
          </div>
          {!withdrawals || withdrawals.length === 0 ? (
            <p className="text-sm text-slate-400">No withdrawal requests yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {withdrawals.map((w) => (
                <li key={w.id} className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">
                    ${Number(w.amount).toFixed(2)}
                  </span>
                  <StatusBadge status={w.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Referral */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        <h2 className="font-semibold text-slate-900">Your referral code</h2>
        <p className="text-sm text-slate-500 mt-1">
          Share this code — earn a % of your referred users&apos; profit (set by admin).
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 font-mono text-sm font-bold text-indigo-700">
          {profile?.referral_code || "Not generated yet"}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    approved: "bg-indigo-50 text-indigo-700 border-indigo-200",
    paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
    rejected: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold capitalize ${
        styles[status] || "bg-slate-50 text-slate-600 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}