import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ClipboardList,
  History,
  LayoutDashboard,
  QrCode,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/role";
import { signOut } from "@/lib/auth/actions";

const NAV = [
  { href: "/admin", label: "Users", icon: Users },
  { href: "/admin/deposits", label: "Deposits", icon: ClipboardList },
  { href: "/admin/withdrawals", label: "Withdrawals", icon: Wallet },
  { href: "/admin/qr", label: "QR / Wallet", icon: QrCode },
  { href: "/admin/cycles", label: "Cycles", icon: LayoutDashboard },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/audit", label: "Audit log", icon: History },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const res = await requireAdmin();
  if (!res) redirect("/dashboard");

  const { user, profile } = res;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-900">My Oro</span>
              <span className="ml-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
                ADMIN
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-slate-500">
              {profile?.full_name || user.email}
            </span>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 transition"
              >
                Sign out
              </button>
              <Link
          href="/dashboard"
          className="rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-indigo-700 transition"
        >
          ← Dashboard
        </Link>
            </form>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto bg-white rounded-2xl border border-slate-200 p-1.5 mb-6">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 whitespace-nowrap rounded-xl px-3 sm:px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-emerald-600 transition"
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {children}
      </div>
    </div>
  );
}