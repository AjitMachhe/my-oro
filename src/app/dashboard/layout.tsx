import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeftRight,
  History,
  LayoutDashboard,
  Share2,
  Upload,
  User,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth/role";
import { signOut } from "@/lib/auth/actions";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/deposit", label: "Deposit", icon: Upload },
  { href: "/dashboard/withdraw", label: "Withdraw", icon: ArrowLeftRight },
  { href: "/dashboard/history", label: "History", icon: History },
  { href: "/dashboard/referral", label: "Referral", icon: Share2 },
  { href: "/dashboard/profile", label: "Profile", icon: User },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const res = await requireUser();
  if (!res) redirect("/login");

  const { user, profile } = res;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-slate-900">My Oro</span>
          </Link>

          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-slate-500">
              {profile?.full_name || user.email}
            </span>

            {profile?.role === "admin" && (
              <Link
                href="/admin"
                className="rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-700 transition"
              >
                Admin Panel
              </Link>
            )}

            <form action={signOut}>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 transition"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto bg-white rounded-2xl border border-slate-200 p-1.5 mb-6">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 whitespace-nowrap rounded-xl px-3 sm:px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition"
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {children}
      </div>

      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-400">
        Trading involves significant risk. My Oro is not responsible for any trading losses.
      </footer>
    </div>
  );
}

// import Link from "next/link";
// import { redirect } from "next/navigation";
// import {
//   ArrowLeftRight,
//   History,
//   LayoutDashboard,
//   Share2,
//   Upload,
//   User,
//   Wallet,
// } from "lucide-react";
// import { requireUser } from "@/lib/auth/role";
// import { signOut } from "@/lib/auth/actions";

// const NAV = [
//   { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
//   { href: "/dashboard/deposit", label: "Deposit", icon: Upload },
//   { href: "/dashboard/withdraw", label: "Withdraw", icon: ArrowLeftRight },
//   { href: "/dashboard/history", label: "History", icon: History },
//   { href: "/dashboard/referral", label: "Referral", icon: Share2 },
//   { href: "/dashboard/profile", label: "Profile", icon: User },
// ];

// export default async function DashboardLayout({
//   children,
// }: {
//   children: React.ReactNode;
// }) {
//   const res = await requireUser();
//   if (!res) redirect("/login");

//   const { user, profile } = res;

//   return (
//     <div className="min-h-screen bg-slate-50 flex flex-col">
//       <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
//         <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
//           <Link href="/dashboard" className="flex items-center gap-2">
//             <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
//               <Wallet className="w-5 h-5 text-white" />
//             </div>
//             <span className="text-lg font-bold text-slate-900">My Oro</span>
//           </Link>
//           <div className="flex items-center gap-3 text-sm">
//             <span className="hidden sm:inline text-slate-500">
//               {profile?.full_name || user.email}
//             </span>
//             <Link
//               href="/dashboard"
//               className="rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-indigo-700 transition"
//             >
//               ← Dashboard
//             </Link>
//             <form action={signOut}>
//               <button
//                 type="submit"
//                 className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 transition"
//               >
//                 Sign out
//               </button>
//             </form>
//           </div>

//           {/* <div className="flex items-center gap-3 text-sm">
//             <span className="hidden sm:inline text-slate-500">
//               {profile?.full_name || user.email}
//             </span>
//             {profile?.role === "admin" && (
//               <Link
//                 href="/admin"
//                 className="rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-700 transition"
//               >
//                 Admin Panel
//               </Link>
//             )}
//             <form action={signOut}>
//               <button
//                 type="submit"
//                 className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 transition"
//               >
//                 Sign out
//               </button>
//             </form>
//           </div> */}

//           {/* <div className="flex items-center gap-3 text-sm">
//             <span className="hidden sm:inline text-slate-500">
//               {profile?.full_name || user.email}
//             </span>
//             <form action={signOut}>
//               <button
//                 type="submit"
//                 className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 transition"
//               >
//                 Sign out
//               </button>
//             </form>
//           </div> */}
//         </div>
//       </header>

//       <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
//         <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto bg-white rounded-2xl border border-slate-200 p-1.5 mb-6">
//           {NAV.map((item) => {
//             const Icon = item.icon;
//             return (
//               <Link
//                 key={item.href}
//                 href={item.href}
//                 className="flex items-center gap-2 whitespace-nowrap rounded-xl px-3 sm:px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition"
//               >
//                 <Icon className="w-4 h-4" />
//                 {item.label}
//               </Link>
//             );
//           })}
//         </nav>

//         {children}
//       </div>

//       <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-400">
//         Trading involves significant risk. My Oro is not responsible for any trading losses.
//       </footer>
//     </div>
//   );
// }