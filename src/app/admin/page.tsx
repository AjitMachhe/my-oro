import { requireAdmin } from "@/lib/auth/role";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/actions";

export default async function AdminPage() {
  const res = await requireAdmin();
  if (!res) redirect("/dashboard");

  const { user, profile } = res;

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
          <p className="text-slate-500 mt-1">Logged in as {profile?.full_name || user.email}</p>

          <div className="mt-6 rounded-lg bg-green-50 border border-green-200 p-4 text-green-800 text-sm">
            ✅ Admin access confirmed. You can see this page because your role is <b>admin</b>.
          </div>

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