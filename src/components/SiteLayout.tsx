import Link from "next/link";
import { ShieldAlert, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("site_settings")
    .select("disclaimer_text")
    .eq("id", 1)
    .single();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const disclaimer =
    settings?.disclaimer_text ||
    "My Oro is not responsible for any trading losses. Invest only the amount you can afford to lose.";

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky risk disclaimer */}
      <div className="sticky top-0 z-50 bg-rose-600 text-white text-xs sm:text-sm px-4 py-2 flex items-center justify-center gap-2 text-center">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>{disclaimer}</span>
      </div>

      {/* Navbar */}
      <header className="bg-white/80 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">
              My Oro
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-4 text-sm font-medium">
            <Link
              href="/how-it-works"
              className="text-slate-600 hover:text-indigo-600 px-3 py-2 rounded-lg transition"
            >
              How it works
            </Link>
            {user ? (
              <Link
                href="/dashboard"
                className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold hover:bg-indigo-700 transition"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-slate-700 hover:text-indigo-600 px-3 py-2 rounded-lg transition"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold hover:bg-indigo-700 transition"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div>
            <span className="font-semibold text-slate-800">My Oro</span> — Your trading
            desk, transparent.
          </div>
          <div className="flex items-center gap-4">
            <Link href="/how-it-works" className="hover:text-indigo-600">
              How it works
            </Link>
            <Link href="/login" className="hover:text-indigo-600">
              Login
            </Link>
          </div>
        </div>
        <div className="border-t border-slate-100 px-4 py-4 text-center text-xs text-slate-400">
          Trading involves significant risk. My Oro is not a gold-backed product and does
          not hold or trade gold.
        </div>
      </footer>
    </div>
  );
}