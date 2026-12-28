export const instant = false;
import { requireAdmin } from "@/lib/auth/role";

export default async function AdminAuditPage() {
  const res = await requireAdmin();
  if (!res) return null;
  const { supabase } = res;

  const { data: logs } = await supabase
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  const adminIds = Array.from(
    new Set((logs || []).map((l) => l.admin_id).filter(Boolean))
  ) as string[];

  const { data: admins } = await supabase
    .from("profiles")
    .select("id, email")
    .in("id", adminIds);

  const adminMap = new Map((admins || []).map((a) => [a.id, a.email]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit log</h1>
        <p className="text-slate-500 text-sm mt-1">
          Last 200 admin actions with before/after data.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        {!logs || logs.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No admin actions logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3">When</th>
                  <th className="text-left px-4 py-3">Admin</th>
                  <th className="text-left px-4 py-3">Action</th>
                  <th className="text-left px-4 py-3">Target</th>
                  <th className="text-left px-4 py-3">Reason</th>
                  <th className="text-left px-4 py-3">Before → After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(logs || []).map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(l.created_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {l.admin_id ? adminMap.get(l.admin_id) || "—" : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-emerald-700">
                        {l.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {l.target_table}
                      {l.target_id ? ` · ${String(l.target_id).slice(0, 8)}…` : ""}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {l.reason || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {l.before_data && (
                        <pre className="whitespace-pre-wrap break-all text-[10px] bg-slate-50 rounded p-1 mb-1 border border-slate-100">
                          {JSON.stringify(l.before_data)}
                        </pre>
                      )}
                      {l.after_data && (
                        <pre className="whitespace-pre-wrap break-all text-[10px] bg-emerald-50 rounded p-1 border border-emerald-100">
                          {JSON.stringify(l.after_data)}
                        </pre>
                      )}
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