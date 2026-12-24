import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Split,
  Wallet,
} from "lucide-react";
import SiteLayout from "@/components/SiteLayout";

export default function HowItWorksPage() {
  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          How My Oro works
        </h1>
        <p className="text-slate-600 mt-3">
          Transparent rules, weekly cycles, and clear profit sharing. Read everything
          carefully before depositing.
        </p>

        <div className="mt-10 space-y-6">
          {/* Step 1 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                1
              </div>
              <h2 className="text-xl font-bold text-slate-900">Deposit USDT (BEP20)</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Minimum deposit is <strong>100 USDT</strong>, in multiples of 100.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Scan the BEP20 QR code in your dashboard, send USDT, then upload the payment
                screenshot.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Admin approves your deposit and it joins the trading pool the following{" "}
                <strong>Monday (IST)</strong>.
              </li>
            </ul>
          </div>

          {/* Step 2 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                2
              </div>
              <h2 className="text-xl font-bold text-slate-900">Weekly Trading Cycle</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2">
                <CalendarDays className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Deposits are pooled and added every <strong>Monday</strong>.
              </li>
              <li className="flex gap-2">
                <CalendarDays className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Trading runs <strong>Monday to Friday</strong>.
              </li>
              <li className="flex gap-2">
                <Clock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Saturday and Sunday are idle/reset days.
              </li>
            </ul>
          </div>

          {/* Step 3 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                3
              </div>
              <h2 className="text-xl font-bold text-slate-900">Profit Split (70 / 30)</h2>
            </div>
            <div className="mt-4 flex items-start gap-2 text-sm text-slate-600">
              <Split className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p>
                  When the pool ends the week in profit, the operator keeps <strong>70%</strong>{" "}
                  and active users share <strong>30%</strong> pro-rata to their deposit.
                </p>
                <p className="mt-2">
                  If the pool loses money in a cycle, losses are shared pro-rata against each
                  user&apos;s principal. Your balance becomes your principal minus your share of
                  the loss.
                </p>
                <p className="mt-2 font-medium text-slate-800">
                  Example: Deposit 100 USDT. Pool gains +50% → your profit share is +15 USDT →
                  balance 115 USDT. Pool loses −20% → balance 80 USDT.
                </p>
              </div>
            </div>
          </div>

          {/* Step 4 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                4
              </div>
              <h2 className="text-xl font-bold text-slate-900">Friday Withdrawals</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2">
                <Wallet className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Withdrawals are processed only on <strong>Friday end of day (IST)</strong>.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Minimum withdrawal: any amount from your available balance.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Paid in USDT (BEP20). No fees from My Oro — only network gas applies.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                Withdrawing more than your principal removes you from the active pool.
              </li>
            </ul>
          </div>

          {/* Risk warning */}
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-rose-800">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="w-5 h-5" />
              Important Risk Warning
            </div>
            <p className="mt-2 text-sm">
              Trading involves significant risk. My Oro is not responsible for any trading
              losses. Invest only the amount you can afford to lose. My Oro is not a
              gold-backed product and does not hold or trade gold.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white px-6 py-3 font-semibold hover:bg-indigo-700 transition"
          >
            Create an account
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-white border border-slate-300 text-slate-800 px-6 py-3 font-semibold hover:bg-slate-50 transition"
          >
            Login
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}