import { requireUser } from "@/lib/auth/role";
import ReferralLinkBox from "./ReferralLinkBox";

export default async function ReferralPage() {
  const res = await requireUser();
  if (!res) return null;
  const { supabase, profile, user } = res;

  const { data: refSetting } = await supabase
    .from("referral_settings")
    .select("*")
    .eq("id", 1)
    .single();

  const { data: earnings } = await supabase
    .from("referral_earnings")
    .select("*")
    .eq("referrer_id", user.id)
    .order("created_at", { ascending: false });

  const { count: referredCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("referred_by", user.id);

  const totalEarned = (earnings || []).reduce((s, e) => s + Number(e.amount), 0);
  const pending = (earnings || [])
    .filter((e) => e.status === "pending")
    .reduce((s, e) => s + Number(e.amount), 0);
  const paid = totalEarned - pending;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Referral program</h1>
        <p className="text-slate-500 text-sm mt-1">
          Share your link — earn{" "}
          <strong>
            {refSetting?.is_active ? `${refSetting.profit_share_pct}%` : "0%"}
          </strong>{" "}
          of your referred users&apos; profit share.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-3">Your referral code</h2>
        <div className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-2 font-mono text-sm font-bold text-indigo-700">
          {profile?.referral_code || "Not generated"}
        </div>

        {profile?.referral_code && (
          <div className="mt-4">
            <ReferralLinkBox code={profile.referral_code} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat label="Referred users" value={String(referredCount ?? 0)} />
        <Stat label="Total earned" value={`$${totalEarned.toFixed(2)}`} tone="emerald" />
        <Stat label="Pending" value={`$${pending.toFixed(2)}`} tone="amber" />
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Referral earnings</h2>
        </div>
        {!earnings || earnings.length === 0 ? (
          <p className="p-5 text-sm text-slate-400">No referral earnings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-5 py-3">Date</th>
                  <th className="text-left px-5 py-3">Amount</th>
                  <th className="text-left px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {earnings.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {new Date(e.created_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      ${Number(e.amount).toFixed(2)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold capitalize ${
                          e.status === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {e.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: string;
  tone?: "slate" | "emerald" | "amber";
}) {
  const color =
    tone === "emerald"
      ? "text-emerald-600"
      : tone === "amber"
      ? "text-amber-600"
      : "text-slate-900";
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-extrabold ${color}`}>{value}</p>
    </div>
  );
}