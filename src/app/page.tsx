import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, QrCode, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import SiteLayout from "@/components/SiteLayout";
import PnLCountUp from "@/components/PnLCountUp";
import AccountBalanceCard from "@/components/AccountBalanceCard";
import ProfitCalendar from "@/components/ProfitCalendar";
import AutoRefresh from "@/components/AutoRefresh";
import { createClient } from "@/lib/supabase/server";

async function HomeData() {
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .single();

  const { data: account } = await supabase
    .from("account_snapshots")
    .select("*")
    .eq("id", 1)
    .single();

  const { data: trades } = await supabase
    .from("trades")
    .select("*")
    .order("open_time", { ascending: false })
    .limit(50);

  const tradeList = trades || [];
  const hasTrades = tradeList.length > 0;

  // Today's date in IST
  const nowIST = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
  );
  const todayKey = `${nowIST.getFullYear()}-${String(
    nowIST.getMonth() + 1
  ).padStart(2, "0")}-${String(nowIST.getDate()).padStart(2, "0")}`;
  const monthKey = `${nowIST.getFullYear()}-${String(
    nowIST.getMonth() + 1
  ).padStart(2, "0")}`;

  // Filter trades to today (by open_time or close_time in IST)
  // const todayTrades = tradeList.filter((t) => {
  //   const ts = t.close_time || t.open_time;
  //   if (!ts) return false;
  //   const ist = new Date(
  //     new Date(ts).toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
  //   );
  //   const key = `${ist.getFullYear()}-${String(ist.getMonth() + 1).padStart(
  //     2,
  //     "0"
  //   )}-${String(ist.getDate()).padStart(2, "0")}`;
  //   return key === todayKey;
  // });
  // Include: today's closed trades + ALL currently open trades
const todayTrades = tradeList.filter((t) => {
  if (t.is_open) return true;  // any open trade counts
  const ts = t.close_time || t.open_time;
  if (!ts) return false;
  const ist = new Date(
    new Date(ts).toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
  );
  const key = `${ist.getFullYear()}-${String(ist.getMonth() + 1).padStart(2, "0")}-${String(ist.getDate()).padStart(2, "0")}`;
  return key === todayKey;
});

  // Today's PnL = open floating + closed realized for today only
  const todayPnL = todayTrades.reduce(
    (sum, t) => sum + Number(t.is_open ? t.floating_pnl || 0 : t.profit || 0),
    0
  );

  // Calendar = only closed trades grouped by close date (IST)
  const dayMap = new Map<string, { profit: number; trades: number }>();
  for (const t of tradeList) {
    if (t.is_open || !t.close_time) continue;
    const closeIST = new Date(
      new Date(t.close_time).toLocaleString("en-US", {
        timeZone: "Asia/Kolkata",
      })
    );
    const key = `${closeIST.getFullYear()}-${String(
      closeIST.getMonth() + 1
    ).padStart(2, "0")}-${String(closeIST.getDate()).padStart(2, "0")}`;
    const cur = dayMap.get(key) || { profit: 0, trades: 0 };
    cur.profit += Number(t.profit || 0);
    cur.trades += 1;
    dayMap.set(key, cur);
  }

  const calendarDays = Array.from(dayMap.entries())
    .filter(([k]) => k.startsWith(monthKey))
    .map(([date, v]) => ({ date, profit: v.profit, trades: v.trades }));

  return (
    <SiteLayout>
      <AutoRefresh intervalMs={2000} />

      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-12">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1 mb-4">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
              Live Trading Desk
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              Your trading desk,{" "}
              <span className="text-indigo-600">transparent.</span>
            </h1>
            <p className="mt-4 text-slate-600 text-base sm:text-lg">
              Daily live PnL, weekly Friday settlements, and 30% profit share credited to
              active accounts. Minimum deposit 100 USDT (BEP20).
            </p>
          </div>

          {/* Live Account Balance */}
          <div className="mt-10">
            <AccountBalanceCard account={account} />
          </div>

          {/* Today's PnL */}
          <div className="mt-8 max-w-2xl mx-auto">
            <div className="rounded-3xl bg-white border border-slate-200 shadow-lg shadow-indigo-100/60 p-8 text-center">
              <p className="text-sm font-medium text-slate-500">
                Today&apos;s Live PnL
              </p>

              {!hasTrades ? (
                <p className="mt-3 text-2xl font-bold text-slate-400">No trades today</p>
              ) : (
                <div className="mt-3 flex items-center justify-center gap-2">
                  {todayPnL >= 0 ? (
                    <TrendingUp className="w-7 h-7 text-emerald-600" />
                  ) : (
                    <TrendingDown className="w-7 h-7 text-rose-600" />
                  )}
                  <PnLCountUp value={todayPnL} className="text-4xl font-extrabold" />
                </div>
              )}

              <p className="mt-2 text-xs text-slate-400">
                {hasTrades
                  ? `${todayTrades.length} trade${
                      todayTrades.length === 1 ? "" : "s"
                    } today — updates live`
                  : "Waiting for the next market move"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Profit Calendar */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <ProfitCalendar days={calendarDays} monthLabel={monthKey} />
      </section>

      {/* MT5-style trades table */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">Live Trades</h2>
          <span className="text-xs text-slate-400">Updates every 2s</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {!hasTrades ? (
            <div className="p-10 text-center text-slate-500 text-sm">
              No trades today yet. Check back soon.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Symbol</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Volume</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">S / L</th>
                    <th className="px-4 py-3 text-right">T / P</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tradeList.map((t) => {
                    const pnl = Number(t.is_open ? t.floating_pnl || 0 : t.profit || 0);
                    return (
                      <tr
                        key={t.id}
                        className={`hover:bg-slate-50/70 transition ${
                          t.is_open ? "bg-indigo-50/30" : ""
                        }`}
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {t.symbol}
                          {t.is_open && (
                            <span className="ml-1.5 text-[10px] text-indigo-600 font-bold">
                              OPEN
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs">
                          {t.open_time
                            ? new Date(t.open_time).toLocaleString("en-IN", {
                                timeZone: "Asia/Kolkata",
                                dateStyle: "medium",
                                timeStyle: "medium",
                              })
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                              t.direction === "buy"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {t.direction ? t.direction.toLowerCase() : "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700">
                          {Number(t.volume).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700 font-mono">
                          {t.open_price}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500 font-mono">
                          {t.stop_loss ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500 font-mono">
                          {t.take_profit ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700 font-mono">
                          {t.is_open ? "—" : t.close_price}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold ${
                            pnl > 0
                              ? "text-emerald-600"
                              : pnl < 0
                              ? "text-rose-600"
                              : "text-slate-500"
                          }`}
                        >
                          {pnl > 0 ? "+" : ""}
                          {pnl.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* How it works teaser */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10 grid sm:grid-cols-3 gap-6">
          <div>
            <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center mb-3">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-lg">1. Deposit USDT</h3>
            <p className="text-slate-300 text-sm mt-1">
              Minimum 100 USDT on BEP20. Send screenshot for admin approval.
            </p>
          </div>
          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center mb-3">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-lg">2. Weekly Trading Cycle</h3>
            <p className="text-slate-300 text-sm mt-1">
              Pool trades Mon–Fri. You earn 30% of the profit share; operator keeps 70%.
            </p>
          </div>
          <div>
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center mb-3">
              <Wallet className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-lg">3. Friday Settlement</h3>
            <p className="text-slate-300 text-sm mt-1">
              Withdraw your balance any Friday end of day in USDT (BEP20).
            </p>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 text-white px-6 py-3 font-semibold hover:bg-indigo-700 transition"
          >
            Read the full rules
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-sm">
          Loading My Oro...
        </div>
      }
    >
      <HomeData />
    </Suspense>
  );
}

// import { Suspense } from "react";
// import Link from "next/link";
// import { ArrowRight, QrCode, TrendingDown, TrendingUp, Wallet } from "lucide-react";
// import SiteLayout from "@/components/SiteLayout";
// import PnLCountUp from "@/components/PnLCountUp";
// import AccountBalanceCard from "@/components/AccountBalanceCard";
// import ProfitCalendar from "@/components/ProfitCalendar";
// import AutoRefresh from "@/components/AutoRefresh";
// import { createClient } from "@/lib/supabase/server";

// async function HomeData() {
//   const supabase = await createClient();

//   const { data: settings } = await supabase
//     .from("site_settings")
//     .select("*")
//     .eq("id", 1)
//     .single();

//   const { data: account } = await supabase
//     .from("account_snapshots")
//     .select("*")
//     .eq("id", 1)
//     .single();

//   const { data: trades } = await supabase
//     .from("trades")
//     .select("*")
//     .order("open_time", { ascending: false })
//     .limit(50);

//   const tradeList = trades || [];
//   // const totalPnL = tradeList.reduce(
//   //   (sum, t) => sum + Number(t.is_open ? t.floating_pnl || 0 : t.profit || 0),
//   //   0
//   // );


//    const todayPnL = todayTrades.reduce(
//     (sum, t) => sum + Number(t.is_open ? t.floating_pnl || 0 : t.profit || 0),
//     0
//   );
//   // Today's date in IST for filter
//   const nowIST = new Date(
//     new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
//   );
//   const todayKey = `${nowIST.getFullYear()}-${String(
//     nowIST.getMonth() + 1
//   ).padStart(2, "0")}-${String(nowIST.getDate()).padStart(2, "0")}`;
//   const monthKey = `${nowIST.getFullYear()}-${String(
//     nowIST.getMonth() + 1
//   ).padStart(2, "0")}`;

//   // Aggregate closed trades by IST date (for calendar)
//   const dayMap = new Map<string, { profit: number; trades: number }>();
//   for (const t of tradeList) {
//     if (t.is_open || !t.close_time) continue;
//     const closeIST = new Date(
//       new Date(t.close_time).toLocaleString("en-US", {
//         timeZone: "Asia/Kolkata",
//       })
//     );
//     const key = `${closeIST.getFullYear()}-${String(
//       closeIST.getMonth() + 1
//     ).padStart(2, "0")}-${String(closeIST.getDate()).padStart(2, "0")}`;
//     const cur = dayMap.get(key) || { profit: 0, trades: 0 };
//     cur.profit += Number(t.profit || 0);
//     cur.trades += 1;
//     dayMap.set(key, cur);
//   }

//   const calendarDays = Array.from(dayMap.entries())
//     .filter(([k]) => k.startsWith(monthKey))
//     .map(([date, v]) => ({ date, profit: v.profit, trades: v.trades }));

//   const todayTrades = tradeList.filter((t) => {
//     const ts = t.close_time || t.open_time;
//     if (!ts) return false;
//     const ist = new Date(
//       new Date(ts).toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
//     );
//     const key = `${ist.getFullYear()}-${String(ist.getMonth() + 1).padStart(
//       2,
//       "0"
//     )}-${String(ist.getDate()).padStart(2, "0")}`;
//     return key === todayKey;
//   });

//   const hasTrades = tradeList.length > 0;

//   return (
//     <SiteLayout>
//       <AutoRefresh intervalMs={2000} />

//       <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white">
//         <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-12">
//           <div className="text-center max-w-3xl mx-auto">
//             <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1 mb-4">
//               <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
//               Live Trading Desk
//             </div>
//             <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
//               Your trading desk,{" "}
//               <span className="text-indigo-600">transparent.</span>
//             </h1>
//             <p className="mt-4 text-slate-600 text-base sm:text-lg">
//               Daily live PnL, weekly Friday settlements, and 30% profit share credited to
//               active accounts. Minimum deposit 100 USDT (BEP20).
//             </p>
//           </div>

//           {/* Live Account Balance */}
//           <div className="mt-10">
//             <AccountBalanceCard account={account} />
//           </div>

//           {/* Today's PnL */}
//           <div className="mt-8 max-w-2xl mx-auto">
//             <div className="rounded-3xl bg-white border border-slate-200 shadow-lg shadow-indigo-100/60 p-8 text-center">
//               <p className="text-sm font-medium text-slate-500">
//                 Today&apos;s Live PnL
//               </p>

//               {!hasTrades ? (
//                 <p className="mt-3 text-2xl font-bold text-slate-400">No trades today</p>
//               ) : (
//                 <div className="mt-3 flex items-center justify-center gap-2">
//                   {totalPnL >= 0 ? (
//                     <TrendingUp className="w-7 h-7 text-emerald-600" />
//                   ) : (
//                     <TrendingDown className="w-7 h-7 text-rose-600" />
//                   )}
//                   /* <PnLCountUp value={totalPnL} className="text-4xl font-extrabold" /> */
//                    <PnLCountUp value={todayPnL} className="text-4xl font-extrabold" />

//                 </div>
//               )}

//               <p className="mt-2 text-xs text-slate-400">
//                 {hasTrades
//                   ? `${todayTrades.length} trade${
//                       todayTrades.length === 1 ? "" : "s"
//                     } today — updates live`
//                   : "Waiting for the next market move"}
//               </p>
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* Profit Calendar */}
//       <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
//         <ProfitCalendar days={calendarDays} monthLabel={monthKey} />
//       </section>

//       {/* MT5-style trades table */}
//       <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
//         <div className="flex items-center justify-between mb-4">
//           <h2 className="text-xl font-bold text-slate-900">Live Trades</h2>
//           <span className="text-xs text-slate-400">Updates every 2s</span>
//         </div>

//         <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
//           {!hasTrades ? (
//             <div className="p-10 text-center text-slate-500 text-sm">
//               No trades today yet. Check back soon.
//             </div>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="w-full text-sm text-left whitespace-nowrap">
//                 <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
//                   <tr>
//                     <th className="px-4 py-3">Symbol</th>
//                     <th className="px-4 py-3">Time</th>
//                     <th className="px-4 py-3">Type</th>
//                     <th className="px-4 py-3 text-right">Volume</th>
//                     <th className="px-4 py-3 text-right">Price</th>
//                     <th className="px-4 py-3 text-right">S / L</th>
//                     <th className="px-4 py-3 text-right">T / P</th>
//                     <th className="px-4 py-3 text-right">Price</th>
//                     <th className="px-4 py-3 text-right">Profit</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {tradeList.map((t) => {
//                     const pnl = Number(t.is_open ? t.floating_pnl || 0 : t.profit || 0);
//                     return (
//                       <tr
//                         key={t.id}
//                         className={`hover:bg-slate-50/70 transition ${
//                           t.is_open ? "bg-indigo-50/30" : ""
//                         }`}
//                       >
//                         <td className="px-4 py-3 font-semibold text-slate-900">
//                           {t.symbol}
//                           {t.is_open && (
//                             <span className="ml-1.5 text-[10px] text-indigo-600 font-bold">
//                               OPEN
//                             </span>
//                           )}
//                         </td>
//                         <td className="px-4 py-3 text-slate-500 text-xs">
//                           {t.open_time
//                             ? new Date(t.open_time).toLocaleString("en-IN", {
//                                 timeZone: "Asia/Kolkata",
//                                 dateStyle: "medium",
//                                 timeStyle: "medium",
//                               })
//                             : "—"}
//                         </td>
//                         <td className="px-4 py-3">
//                           <span
//                             className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
//                               t.direction === "buy"
//                                 ? "bg-emerald-50 text-emerald-700"
//                                 : "bg-rose-50 text-rose-700"
//                             }`}
//                           >
//                             {t.direction ? t.direction.toLowerCase() : "—"}
//                           </span>
//                         </td>
//                         <td className="px-4 py-3 text-right text-slate-700">
//                           {Number(t.volume).toFixed(2)}
//                         </td>
//                         <td className="px-4 py-3 text-right text-slate-700 font-mono">
//                           {t.open_price}
//                         </td>
//                         <td className="px-4 py-3 text-right text-slate-500 font-mono">
//                           {t.stop_loss ?? "—"}
//                         </td>
//                         <td className="px-4 py-3 text-right text-slate-500 font-mono">
//                           {t.take_profit ?? "—"}
//                         </td>
//                         <td className="px-4 py-3 text-right text-slate-700 font-mono">
//                           {t.is_open ? "—" : t.close_price}
//                         </td>
//                         <td
//                           className={`px-4 py-3 text-right font-bold ${
//                             pnl > 0
//                               ? "text-emerald-600"
//                               : pnl < 0
//                               ? "text-rose-600"
//                               : "text-slate-500"
//                           }`}
//                         >
//                           {pnl > 0 ? "+" : ""}
//                           {pnl.toFixed(2)}
//                         </td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </div>
//       </section>

//       {/* How it works teaser */}
//       <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
//         <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10 grid sm:grid-cols-3 gap-6">
//           <div>
//             <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center mb-3">
//               <QrCode className="w-5 h-5" />
//             </div>
//             <h3 className="font-semibold text-lg">1. Deposit USDT</h3>
//             <p className="text-slate-300 text-sm mt-1">
//               Minimum 100 USDT on BEP20. Send screenshot for admin approval.
//             </p>
//           </div>
//           <div>
//             <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center mb-3">
//               <TrendingUp className="w-5 h-5" />
//             </div>
//             <h3 className="font-semibold text-lg">2. Weekly Trading Cycle</h3>
//             <p className="text-slate-300 text-sm mt-1">
//               Pool trades Mon–Fri. You earn 30% of the profit share; operator keeps 70%.
//             </p>
//           </div>
//           <div>
//             <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center mb-3">
//               <Wallet className="w-5 h-5" />
//             </div>
//             <h3 className="font-semibold text-lg">3. Friday Settlement</h3>
//             <p className="text-slate-300 text-sm mt-1">
//               Withdraw your balance any Friday end of day in USDT (BEP20).
//             </p>
//           </div>
//         </div>

//         <div className="mt-8 text-center">
//           <Link
//             href="/how-it-works"
//             className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 text-white px-6 py-3 font-semibold hover:bg-indigo-700 transition"
//           >
//             Read the full rules
//             <ArrowRight className="w-4 h-4" />
//           </Link>
//         </div>
//       </section>
//     </SiteLayout>
//   );
// }

// export default function HomePage() {
//   return (
//     <Suspense
//       fallback={
//         <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-sm">
//           Loading My Oro...
//         </div>
//       }
//     >
//       <HomeData />
//     </Suspense>
//   );
// }

// // import { Suspense } from "react";
// // import Link from "next/link";
// // import { ArrowRight, QrCode, TrendingDown, TrendingUp, Wallet } from "lucide-react";
// // import SiteLayout from "@/components/SiteLayout";
// // import PnLCountUp from "@/components/PnLCountUp";
// // import { createClient } from "@/lib/supabase/server";
// // import AutoRefresh from "@/components/AutoRefresh";


// // async function HomeData() {
// //   const supabase = await createClient();

// //   const { data: settings } = await supabase
// //     .from("site_settings")
// //     .select("*")
// //     .eq("id", 1)
// //     .single();

// //   const { data: trades } = await supabase
// //     .from("trades")
// //     .select("*")
// //     .order("open_time", { ascending: false })
// //     .limit(20);

// //   const tradeList = trades || [];
// //   const totalPnL = tradeList.reduce(
// //     (sum, t) => sum + Number(t.is_open ? t.floating_pnl || 0 : t.profit || 0),
// //     0
// //   );

// //   const hasTrades = tradeList.length > 0;

// //   return (
// //     <SiteLayout>
// //        <AutoRefresh intervalMs={2000} />
// //       {/* Hero */}
// //       <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white">
// //         <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-12">
// //           <div className="text-center max-w-3xl mx-auto">
// //             <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1 mb-4">
// //               <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
// //               Live Trading Desk
// //             </div>
// //             <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
// //               Your trading desk,{" "}
// //               <span className="text-indigo-600">transparent.</span>
// //             </h1>
// //             <p className="mt-4 text-slate-600 text-base sm:text-lg">
// //               Daily live PnL, weekly Friday settlements, and 30% profit share credited to
// //               active accounts. Minimum deposit 100 USDT (BEP20).
// //             </p>
// //           </div>

// //           {/* Big PnL Card */}
// //           <div className="mt-10 max-w-2xl mx-auto">
// //             <div className="rounded-3xl bg-white border border-slate-200 shadow-lg shadow-indigo-100/60 p-8 text-center">
// //               <p className="text-sm font-medium text-slate-500">Today&apos;s Live PnL</p>

// //               {!hasTrades ? (
// //                 <p className="mt-3 text-2xl font-bold text-slate-400">No trades today</p>
// //               ) : (
// //                 <div className="mt-3 flex items-center justify-center gap-2">
// //                   {totalPnL >= 0 ? (
// //                     <TrendingUp className="w-7 h-7 text-emerald-600" />
// //                   ) : (
// //                     <TrendingDown className="w-7 h-7 text-rose-600" />
// //                   )}
// //                   <PnLCountUp value={totalPnL} className="text-4xl font-extrabold" />
// //                 </div>
// //               )}

// //               <p className="mt-2 text-xs text-slate-400">
// //                 {hasTrades
// //                   ? `Based on ${tradeList.length} trade${
// //                       tradeList.length === 1 ? "" : "s"
// //                     } — updates live`
// //                   : "Waiting for the next market move"}
// //               </p>
// //             </div>
// //           </div>
// //         </div>
// //       </section>

// //       {/* Trades table */}
// //       <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
// //         <div className="flex items-center justify-between mb-4">
// //           <h2 className="text-xl font-bold text-slate-900">Recent Trades</h2>
// //           <span className="text-xs text-slate-400">Auto-refreshes</span>
// //         </div>

// //         <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
// //           {!hasTrades ? (
// //             <div className="p-10 text-center text-slate-500 text-sm">
// //               No trades today yet. Check back soon.
// //             </div>
// //           ) : (
// //             <div className="overflow-x-auto">
// //               <table className="w-full text-sm text-left whitespace-nowrap">
// //                 <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
// //                   <tr>
// //                     {settings?.show_symbol && <th className="px-4 py-3">Symbol</th>}
// //                     {settings?.show_time && <th className="px-4 py-3">Time</th>}
// //                     {settings?.show_type && <th className="px-4 py-3">Type</th>}
// //                     {settings?.show_volume && <th className="px-4 py-3">Volume</th>}
// //                     {settings?.show_prices && <th className="px-4 py-3">Price</th>}
// //                     {settings?.show_sl && <th className="px-4 py-3">S / L</th>}
// //                     {settings?.show_tp && <th className="px-4 py-3">T / P</th>}
// //                     {settings?.show_close_price && <th className="px-4 py-3">Price</th>}
// //                     {settings?.show_profit && <th className="px-4 py-3 text-right">Profit</th>}
// //                     {settings?.show_ticket && <th className="px-4 py-3">Ticket</th>}
// //                   </tr>
// //                 </thead>
// //                 <tbody className="divide-y divide-slate-100">
// //                   {tradeList.map((t) => {
// //                     const pnl = Number(t.is_open ? t.floating_pnl || 0 : t.profit || 0);
// //                     return (
// //                       <tr key={t.id} className="hover:bg-slate-50/70 transition">
// //                         {settings?.show_symbol && (
// //                           <td className="px-4 py-3 font-semibold text-slate-900">
// //                             {t.symbol}
// //                           </td>
// //                         )}
// //                         {settings?.show_time && (
// //                           <td className="px-4 py-3 text-slate-500 text-xs">
// //                             {t.open_time
// //                               ? new Date(t.open_time).toLocaleString("en-IN", {
// //                                   timeZone: "Asia/Kolkata",
// //                                   dateStyle: "medium",
// //                                   timeStyle: "short",
// //                                 })
// //                               : "—"}
// //                           </td>
// //                         )}
// //                         {settings?.show_type && (
// //                           <td className="px-4 py-3">
// //                             <span
// //                               className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
// //                                 t.direction === "buy"
// //                                   ? "bg-emerald-50 text-emerald-700"
// //                                   : "bg-rose-50 text-rose-700"
// //                               }`}
// //                             >
// //                               {t.direction ? t.direction.toUpperCase() : "—"}
// //                             </span>
// //                           </td>
// //                         )}
// //                         {settings?.show_volume && (
// //                           <td className="px-4 py-3 text-slate-700">{t.volume}</td>
// //                         )}
// //                         {settings?.show_prices && (
// //                           <td className="px-4 py-3 text-slate-700">{t.open_price}</td>
// //                         )}
// //                         {settings?.show_sl && (
// //                           <td className="px-4 py-3 text-slate-500">
// //                             {t.stop_loss ?? "—"}
// //                           </td>
// //                         )}
// //                         {settings?.show_tp && (
// //                           <td className="px-4 py-3 text-slate-500">
// //                             {t.take_profit ?? "—"}
// //                           </td>
// //                         )}
// //                         {settings?.show_close_price && (
// //                           <td className="px-4 py-3 text-slate-700">
// //                             {t.is_open ? "—" : t.close_price ?? "—"}
// //                           </td>
// //                         )}
// //                         {settings?.show_profit && (
// //                           <td
// //                             className={`px-4 py-3 text-right font-bold ${
// //                               pnl > 0
// //                                 ? "text-emerald-600"
// //                                 : pnl < 0
// //                                 ? "text-rose-600"
// //                                 : "text-slate-500"
// //                             }`}
// //                           >
// //                             {pnl > 0 ? "+" : ""}${pnl.toFixed(2)}
// //                           </td>
// //                         )}
// //                         {settings?.show_ticket && (
// //                           <td className="px-4 py-3 text-slate-500 font-mono text-xs">
// //                             #{t.ticket}
// //                           </td>
// //                         )}
// //                       </tr>
// //                     );
// //                   })}
// //                 </tbody>
// //               </table>
// //             </div>
// //           )}
// //         </div>
// //       </section>

// //       {/* How it works teaser */}
// //       <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
// //         <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10 grid sm:grid-cols-3 gap-6">
// //           <div>
// //             <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center mb-3">
// //               <QrCode className="w-5 h-5" />
// //             </div>
// //             <h3 className="font-semibold text-lg">1. Deposit USDT</h3>
// //             <p className="text-slate-300 text-sm mt-1">
// //               Minimum 100 USDT on BEP20. Send screenshot for admin approval.
// //             </p>
// //           </div>
// //           <div>
// //             <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center mb-3">
// //               <TrendingUp className="w-5 h-5" />
// //             </div>
// //             <h3 className="font-semibold text-lg">2. Weekly Trading Cycle</h3>
// //             <p className="text-slate-300 text-sm mt-1">
// //               Pool trades Mon–Fri. You earn 30% of the profit share; operator keeps 70%.
// //             </p>
// //           </div>
// //           <div>
// //             <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center mb-3">
// //               <Wallet className="w-5 h-5" />
// //             </div>
// //             <h3 className="font-semibold text-lg">3. Friday Settlement</h3>
// //             <p className="text-slate-300 text-sm mt-1">
// //               Withdraw your balance any Friday end of day in USDT (BEP20).
// //             </p>
// //           </div>
// //         </div>

// //         <div className="mt-8 text-center">
// //           <Link
// //             href="/how-it-works"
// //             className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 text-white px-6 py-3 font-semibold hover:bg-indigo-700 transition"
// //           >
// //             Read the full rules
// //             <ArrowRight className="w-4 h-4" />
// //           </Link>
// //         </div>
// //       </section>
// //     </SiteLayout>
// //   );
// // }

// // export default function HomePage() {
// //   return (
// //     <Suspense
// //       fallback={
// //         <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-sm">
// //           Loading My Oro...
// //         </div>
// //       }
// //     >
// //       <HomeData />
// //     </Suspense>
// //   );
// // }