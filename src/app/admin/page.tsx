import { requireAdmin } from "@/lib/auth/role";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/actions";

export default async function AdminPage() {
  const res = await requireAdmin();
  if (!res) redirect("/dashboard");

  const { user, profile } = res;

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 px-8 py-6">
            <h1 className="text-3xl font-bold text-white">Admin Panel</h1>
            <p className="text-emerald-100 text-sm mt-1">
              Logged in as {profile?.full_name || user.email}
            </p>
          </div>

          <div className="p-8">
            <div className="rounded-xl bg-green-50 border border-green-200 p-4 text-green-800 text-sm">
              ✅ Admin access confirmed. You can see this page because your role is{" "}
              <b>admin</b>.
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600">
              Next step: we'll build the full admin panel — users, deposits, withdrawals, QR
              management, cycle control, and settings.
            </div>

            <div className="mt-8 border-t border-slate-100 pt-6">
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
      </div>
    </main>
  );
}