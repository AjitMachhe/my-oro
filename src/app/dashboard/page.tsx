import { requireUser } from "@/lib/auth/role";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/actions";

export default async function DashboardPage() {
  const res = await requireUser();
  if (!res) redirect("/login");

  const { user, profile } = res;

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-indigo-500 px-8 py-6">
            <h1 className="text-3xl font-bold text-white">My Oro</h1>
            <p className="text-indigo-100 text-sm mt-1">
              Welcome back, {profile?.full_name || user.email}
            </p>
          </div>

          <div className="p-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Email</p>
                <p className="font-semibold text-slate-900 mt-1 break-all">{user.email}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Role</p>
                <p className="font-semibold text-slate-900 mt-1 capitalize">
                  {profile?.role || "user"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Referral code</p>
                <p className="font-semibold text-indigo-600 mt-1">
                  {profile?.referral_code || "Not generated yet"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">BEP20 wallet</p>
                <p className="font-semibold text-slate-900 mt-1 break-all">
                  {profile?.bep20_wallet || "Not set"}
                </p>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
              <p className="text-sm text-slate-500">
                Account is active. More features coming soon.
              </p>
              <form action={signOut}>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-700 transition"
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
          <strong>Risk Warning:</strong> My Oro is not responsible for any trading losses. Invest
          only the amount you can afford to lose.
        </div>
      </div>
    </main>
  );
}