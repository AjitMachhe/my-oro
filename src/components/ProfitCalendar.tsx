import { CalendarDays } from "lucide-react";

type DayData = {
  date: string;
  profit: number;
  trades: number;
};

export default function ProfitCalendar({
  days,
  monthLabel,
}: {
  days: DayData[];
  monthLabel: string;
}) {
  const [yearStr, monthStr] = monthLabel.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);

  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const jsDow = firstDay.getUTCDay();
  const offset = (jsDow + 6) % 7;

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dataMap = new Map(days.map((d) => [d.date, d]));

  const cells: Array<{ dayNum: number | null; date: string | null; data: DayData | undefined }> = [];
  for (let i = 0; i < offset; i++) cells.push({ dayNum: null, date: null, data: undefined });
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ dayNum: d, date, data: dataMap.get(date) });
  }
  while (cells.length % 7 !== 0) cells.push({ dayNum: null, date: null, data: undefined });

  const weekDays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

  return (
    <div className="rounded-2xl bg-slate-900 text-white p-5 shadow-lg max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-indigo-400" />
          <h2 className="text-base font-bold">Profit Calendar</h2>
        </div>
        <span className="text-xs text-slate-400">
          {new Date(year, month - 1).toLocaleString("en-US", { month: "long", year: "numeric" })}
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1.5">
        {weekDays.map((w) => (
          <div key={w} className="text-[9px] font-semibold tracking-wider text-slate-500 text-center py-0.5">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, i) => {
          if (!c.dayNum || !c.data) {
            return (
              <div
                key={i}
                className={`relative h-12 rounded-md border ${
                  c.dayNum ? "bg-slate-800/40 border-slate-700/60" : "bg-transparent border-transparent"
                } flex items-center justify-center text-slate-600 text-[10px] group`}
              >
                {c.dayNum ?? ""}
                {c.date && (
                  <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-50">
                    <div className="rounded-lg bg-slate-800 border border-slate-600 px-3 py-2 text-xs shadow-xl whitespace-nowrap">
                      <p className="font-semibold text-white">{c.date}</p>
                      <p className="text-slate-400 mt-0.5">No trades</p>
                    </div>
                  </div>
                )}
              </div>
            );
          }
          const profit = c.data.profit;
          const isPositive = profit > 0;
          const isNegative = profit < 0;
          return (
            <div
              key={i}
              className={`relative h-12 rounded-md border p-1 flex flex-col justify-between text-[9px] leading-tight cursor-help group ${
                isPositive
                  ? "bg-emerald-600 border-emerald-500 text-white"
                  : isNegative
                  ? "bg-rose-600 border-rose-500 text-white"
                  : "bg-slate-800 border-slate-700 text-slate-300"
              }`}
            >
              <span className="opacity-70">{c.dayNum}</span>
              <div>
                <p className="font-bold text-[10px]">
                  {profit >= 0 ? "+" : ""}
                  {profit.toFixed(2)}
                </p>
                <p className="text-[7px] opacity-80">
                  {c.data.trades} trade{c.data.trades === 1 ? "" : "s"}
                </p>
              </div>

              {/* HOVER TOOLTIP */}
              <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-50">
                <div className="rounded-lg bg-slate-800 border border-slate-600 px-3 py-2 text-xs shadow-xl whitespace-nowrap">
                  <p className="font-semibold text-white">{c.date}</p>
                  <p className={`mt-1 font-bold ${isPositive ? "text-emerald-400" : isNegative ? "text-rose-400" : "text-slate-300"}`}>
                    {profit >= 0 ? "+" : ""}${profit.toFixed(2)} USD
                  </p>
                  <p className="text-slate-400 mt-0.5">
                    {c.data.trades} trade{c.data.trades === 1 ? "" : "s"} closed
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-slate-500 mt-3 text-center">
        Hover any day to see PnL details
      </p>
    </div>
  );
}

///////////////////////
// import { CalendarDays } from "lucide-react";

// type DayData = {
//   date: string;
//   profit: number;
//   trades: number;
// };

// export default function ProfitCalendar({
//   days,
//   monthLabel,
// }: {
//   days: DayData[];
//   monthLabel: string;
// }) {
//   const [yearStr, monthStr] = monthLabel.split("-");
//   const year = Number(yearStr);
//   const month = Number(monthStr);

//   const firstDay = new Date(Date.UTC(year, month - 1, 1));
//   const jsDow = firstDay.getUTCDay();
//   const offset = (jsDow + 6) % 7;

//   const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
//   const dataMap = new Map(days.map((d) => [d.date, d]));

//   const cells: Array<{ dayNum: number | null; date: string | null; data: DayData | undefined }> = [];
//   for (let i = 0; i < offset; i++) cells.push({ dayNum: null, date: null, data: undefined });
//   for (let d = 1; d <= daysInMonth; d++) {
//     const date = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
//     cells.push({ dayNum: d, date, data: dataMap.get(date) });
//   }
//   while (cells.length % 7 !== 0) cells.push({ dayNum: null, date: null, data: undefined });

//   const weekDays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

//   return (
//     <div className="rounded-2xl bg-slate-900 text-white p-5 shadow-lg max-w-2xl mx-auto">
//       <div className="flex items-center justify-between mb-4">
//         <div className="flex items-center gap-2">
//           <CalendarDays className="w-4 h-4 text-indigo-400" />
//           <h2 className="text-base font-bold">Profit Calendar</h2>
//         </div>
//         <span className="text-xs text-slate-400">
//           {new Date(year, month - 1).toLocaleString("en-US", { month: "long", year: "numeric" })}
//         </span>
//       </div>

//       <div className="grid grid-cols-7 gap-1 mb-1.5">
//         {weekDays.map((w) => (
//           <div key={w} className="text-[9px] font-semibold tracking-wider text-slate-500 text-center py-0.5">
//             {w}
//           </div>
//         ))}
//       </div>

//       <div className="grid grid-cols-7 gap-1">
//         {cells.map((c, i) => {
//           if (!c.dayNum || !c.data) {
//             return (
//               <div
//                 key={i}
//                 className={`h-12 rounded-md border ${
//                   c.dayNum ? "bg-slate-800/40 border-slate-700/60" : "bg-transparent border-transparent"
//                 } flex items-center justify-center text-slate-600 text-[10px]`}
//               >
//                 {c.dayNum ?? ""}
//               </div>
//             );
//           }
//           const profit = c.data.profit;
//           const isPositive = profit > 0;
//           const isNegative = profit < 0;
//           return (
//             <div
//               key={i}
//               className={`h-12 rounded-md border p-1 flex flex-col justify-between text-[9px] leading-tight ${
//                 isPositive
//                   ? "bg-emerald-600 border-emerald-500 text-white"
//                   : isNegative
//                   ? "bg-rose-600 border-rose-500 text-white"
//                   : "bg-slate-800 border-slate-700 text-slate-300"
//               }`}
//               title={`${c.date} — ${c.data.trades} trade(s), ${profit >= 0 ? "+" : ""}${profit.toFixed(2)}`}
//             >
//               <span className="opacity-70">{c.dayNum}</span>
//               <div>
//                 <p className="font-bold text-[10px]">
//                   {profit >= 0 ? "+" : ""}
//                   {profit.toFixed(0)}
//                 </p>
//                 <p className="text-[7px] opacity-80">
//                   {c.data.trades} trade{c.data.trades === 1 ? "" : "s"}
//                 </p>
//               </div>
//             </div>
//           );
//         })}
//       </div>
//     </div>
//   );
// }

// import { CalendarDays } from "lucide-react";

// type DayData = {
//   date: string; // YYYY-MM-DD (IST)
//   profit: number;
//   trades: number;
// };

// export default function ProfitCalendar({
//   days,
//   monthLabel,
// }: {
//   days: DayData[];
//   monthLabel: string;
// }) {
//   // Build month grid: Monday = first column
//   const [yearStr, monthStr] = monthLabel.split("-");
//   const year = Number(yearStr);
//   const month = Number(monthStr); // 1-12

//   const firstDay = new Date(Date.UTC(year, month - 1, 1));
//   // JS getUTCDay: 0=Sun,1=Mon,...6=Sat
//   const jsDow = firstDay.getUTCDay();
//   // Convert to Monday-first index: Mon=0, Tue=1,...,Sun=6
//   const offset = (jsDow + 6) % 7;

//   const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

//   const dataMap = new Map(days.map((d) => [d.date, d]));

//   const cells: Array<{
//     dayNum: number | null;
//     date: string | null;
//     data: DayData | undefined;
//   }> = [];

//   for (let i = 0; i < offset; i++) {
//     cells.push({ dayNum: null, date: null, data: undefined });
//   }
//   for (let d = 1; d <= daysInMonth; d++) {
//     const date = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(
//       2,
//       "0"
//     )}`;
//     cells.push({ dayNum: d, date, data: dataMap.get(date) });
//   }
//   while (cells.length % 7 !== 0) {
//     cells.push({ dayNum: null, date: null, data: undefined });
//   }

//   const weekDays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

//   return (
//     <div className="rounded-3xl bg-slate-900 text-white p-6 shadow-xl">
//       <div className="flex items-center justify-between mb-5">
//         <div className="flex items-center gap-2">
//           <CalendarDays className="w-5 h-5 text-indigo-400" />
//           <h2 className="text-lg font-bold">Monthly Profit Calendar</h2>
//         </div>
//         <span className="text-xs text-slate-400">
//           {new Date(year, month - 1).toLocaleString("en-US", {
//             month: "long",
//             year: "numeric",
//           })}
//         </span>
//       </div>

//       <div className="grid grid-cols-7 gap-1.5 mb-2">
//         {weekDays.map((w) => (
//           <div
//             key={w}
//             className="text-[10px] font-semibold tracking-wider text-slate-400 text-center py-1"
//           >
//             {w}
//           </div>
//         ))}
//       </div>

//       <div className="grid grid-cols-7 gap-1.5">
//         {cells.map((c, i) => {
//           if (!c.dayNum || !c.data) {
//             return (
//               <div
//                 key={i}
//                 className={`aspect-square rounded-lg border ${
//                   c.dayNum
//                     ? "bg-slate-800/50 border-slate-700"
//                     : "bg-transparent border-transparent"
//                 } flex items-center justify-center text-slate-600 text-xs`}
//               >
//                 {c.dayNum ?? ""}
//               </div>
//             );
//           }
//           const profit = c.data.profit;
//           const isPositive = profit > 0;
//           const isNegative = profit < 0;
//           return (
//             <div
//               key={i}
//               className={`aspect-square rounded-lg border p-1.5 flex flex-col justify-between text-[10px] leading-tight ${
//                 isPositive
//                   ? "bg-emerald-600/90 border-emerald-500 text-white"
//                   : isNegative
//                   ? "bg-rose-600/90 border-rose-500 text-white"
//                   : "bg-slate-800 border-slate-700 text-slate-300"
//               }`}
//             >
//               <span className="text-[9px] opacity-70">{c.dayNum}</span>
//               <div>
//                 <p className="font-bold text-[11px]">
//                   {profit >= 0 ? "+" : ""}
//                   {profit.toFixed(0)}
//                 </p>
//                 <p className="text-[8px] opacity-75">
//                   {c.data.trades} trade{c.data.trades === 1 ? "" : "s"}
//                 </p>
//               </div>
//             </div>
//           );
//         })}
//       </div>
//     </div>
//   );
// }