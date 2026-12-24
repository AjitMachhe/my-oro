import { requireAdmin } from "@/lib/auth/role";
import DepositRow from "./DepositRow";

export default async function AdminDepositsPage() {
  const res = await requireAdmin();
  if (!res) return null;
  const { supabase } = res;

  const { data: deposits } = await supabase
    .from("deposits")
    .select("*")
    .order("created_at", { ascending: false });

  // Enrich with email
  const userIds = Array.from(new Set((deposits || []).map((d) => d.user_id)));
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email, full_name")
    .in("id", userIds);

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Deposits</h1>
        <p className="text-slate-500 text-sm mt-1">
          Approve or reject user deposits after verifying screenshots.
        </p>
      </div>

      <div className="space-y-4">
        {(deposits || []).length === 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">
            No deposits yet.
          </div>
        )}

        {(deposits || []).map((d) => {
          const p = profileMap.get(d.user_id);
          return (
            <div
              key={d.id}
              className="rounded-2xl bg-white border border-slate-200 p-5"
            >
              <div className="flex flex-col md:flex-row gap-5">
                {d.screenshot_url && (
                  <a
                    href={d.screenshot_url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0"
                  >
                    <img
                      src={d.screenshot_url}
                      alt="screenshot"
                      className="w-40 h-40 object-cover rounded-xl border border-slate-200 hover:opacity-90 transition"
                    />
                  </a>
                )}

                <div className="flex-1">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {p?.full_name || p?.email || "Unknown user"}
                      </p>
                      <p className="text-xs text-slate-500">{p?.email}</p>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Amount</p>
                      <p className="font-bold text-slate-900">
                        ${Number(d.amount).toFixed(2)} USDT
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Requested</p>
                      <p className="text-slate-700">
                        {new Date(d.created_at).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    {d.tx_hash && (
                      <div>
                        <p className="text-xs text-slate-500">Tx hash</p>
                        <p className="text-xs font-mono text-slate-700 break-all">
                          {d.tx_hash}
                        </p>
                      </div>
                    )}
                  </div>

                  {d.status === "pending" && <DepositRow id={d.id} />}

                  {d.rejection_reason && (
                    <p className="mt-3 text-xs text-rose-600">
                      Rejection reason: {d.rejection_reason}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    approved: "bg-indigo-50 text-indigo-700 border-indigo-200",
    rejected: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold capitalize ${
        styles[status] || "bg-slate-50 text-slate-600 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}