import { requireUser } from "@/lib/auth/role";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/actions";

export default async function DashboardPage() {
  const res = await requireUser();
  if (!res) redirect("/login");

  const { user, profile } = res;

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">Welcome, {profile?.full_name || user.email}</p>

          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium">{user.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium">{profile?.role}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Referral code</dt>
              <dd className="font-medium">{profile?.referral_code || "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">BEP20 wallet</dt>
              <dd className="font-medium">{profile?.bep20_wallet || "Not set"}</dd>
            </div>
          </dl>

          <form action={signOut} className="mt-8">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-700 transition"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}