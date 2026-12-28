import { requireAdmin } from "@/lib/auth/role";
import AdjustBalanceModal from "./AdjustBalanceModal";

export default async function AdminUsersPage() {
  const res = await requireAdmin();
  if (!res) return null;
  const { supabase } = res;

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  const { data: balances } = await supabase
    .from("user_balances")
    .select("*")
    .order("updated_at", { ascending: false });

  const latestBalanceByUser = new Map<
    string,
    { balance: number; principal: number; profit: number }
  >();
  (balances || []).forEach((b) => {
    if (!latestBalanceByUser.has(b.user_id)) {
      latestBalanceByUser.set(b.user_id, {
        balance: Number(b.balance),
        principal: Number(b.principal),
        profit: Number(b.profit_share),
      });
    }
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users</h1>
        <p className="text-slate-500 text-sm mt-1">
          {profiles?.length || 0} registered account{profiles?.length === 1 ? "" : "s"}.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">User</th>
                <th className="text-left px-4 py-3">Role</th>
                <th className="text-right px-4 py-3">Principal</th>
                <th className="text-right px-4 py-3">Profit</th>
                <th className="text-right px-4 py-3">Balance</th>
                <th className="text-left px-4 py-3">Wallet</th>
                <th className="text-right px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(profiles || []).map((p) => {
                const b = latestBalanceByUser.get(p.id);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {p.full_name || "—"}
                      </div>
                      <div className="text-xs text-slate-500">{p.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                          p.role === "admin"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {p.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      ${(b?.principal || 0).toFixed(2)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-semibold ${
                        (b?.profit || 0) > 0
                          ? "text-emerald-600"
                          : (b?.profit || 0) < 0
                          ? "text-rose-600"
                          : "text-slate-500"
                      }`}
                    >
                      ${(b?.profit || 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      ${(b?.balance || 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-600">
                      {p.bep20_wallet
                        ? `${p.bep20_wallet.slice(0, 6)}…${p.bep20_wallet.slice(-4)}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <AdjustBalanceModal userId={p.id} email={p.email} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}