import { requireAdmin } from "@/lib/auth/role";
import WithdrawalRow from "./WithdrawalRow";

export default async function AdminWithdrawalsPage() {
  const res = await requireAdmin();
  if (!res) return null;
  const { supabase } = res;

  const { data: withdrawals } = await supabase
    .from("withdrawals")
    .select("*")
    .order("created_at", { ascending: false });

  const userIds = Array.from(new Set((withdrawals || []).map((w) => w.user_id)));
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email, full_name")
    .in("id", userIds);

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Withdrawals</h1>
        <p className="text-slate-500 text-sm mt-1">
          Approve, mark paid (send USDT first, then paste tx hash), or reject.
        </p>
      </div>

      <div className="space-y-4">
        {(withdrawals || []).length === 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">
            No withdrawal requests yet.
          </div>
        )}

        {(withdrawals || []).map((w) => {
          const p = profileMap.get(w.user_id);
          return (
            <div key={w.id} className="rounded-2xl bg-white border border-slate-200 p-5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="font-semibold text-slate-900">
                    {p?.full_name || p?.email || "Unknown"}
                  </p>
                  <p className="text-xs text-slate-500">{p?.email}</p>
                </div>
                <StatusBadge status={w.status} />
              </div>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Amount</p>
                  <p className="font-bold text-slate-900">
                    ${Number(w.amount).toFixed(2)} USDT
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Requested</p>
                  <p className="text-slate-700 text-xs">
                    {new Date(w.created_at).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Wallet</p>
                  <p className="text-xs font-mono text-slate-700 break-all">
                    {w.wallet_address}
                  </p>
                </div>
              </div>

              {(w.status === "pending" || w.status === "approved") && (
                <WithdrawalRow id={w.id} status={w.status} />
              )}

              {w.status === "paid" && w.tx_hash && (
                <p className="mt-3 text-xs text-emerald-700">
                  Paid — tx: <span className="font-mono">{w.tx_hash}</span>
                </p>
              )}

              {w.rejection_reason && (
                <p className="mt-3 text-xs text-rose-600">
                  Rejection reason: {w.rejection_reason}
                </p>
              )}
            </div>
          );
        })}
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