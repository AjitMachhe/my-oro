import { requireUser } from "@/lib/auth/role";
import WithdrawForm from "./WithdrawForm";

export default async function WithdrawPage() {
  const res = await requireUser();
  if (!res) return null;
  const { supabase, profile, user } = res;

  const { data: bal } = await supabase
    .from("user_balances")
    .select("balance")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .single();

  const available = Number(bal?.balance || 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Request withdrawal</h1>
        <p className="text-slate-500 text-sm mt-1">
          Withdrawals are paid only on Friday end of day (IST) in USDT BEP20.
        </p>
      </div>

      <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 text-sm text-indigo-800">
        <p>
          <strong>Available balance:</strong> ${available.toFixed(2)} USDT
        </p>
        <p className="mt-1 text-xs text-indigo-700">
          If you withdraw more than your principal, you exit the trading pool.
        </p>
      </div>

      <WithdrawForm
        available={available}
        savedWallet={profile?.bep20_wallet || ""}
      />
    </div>
  );
}