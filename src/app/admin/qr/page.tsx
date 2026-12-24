import { requireAdmin } from "@/lib/auth/role";
import QRForm from "./QRForm";

export default async function AdminQRPage() {
  const res = await requireAdmin();
  if (!res) return null;
  const { supabase } = res;

  const { data: active } = await supabase
    .from("qr_configs")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  const { data: archived } = await supabase
    .from("qr_configs")
    .select("*")
    .eq("is_active", false)
    .order("archived_at", { ascending: false })
    .limit(10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">QR / Wallet</h1>
        <p className="text-slate-500 text-sm mt-1">
          Users see this QR code and wallet address on their Deposit page. Old QR is archived.
        </p>
      </div>

      {active && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs uppercase text-slate-500 font-semibold mb-3">
            Current active QR
          </p>
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <img
              src={active.qr_image_url}
              alt="QR"
              className="w-40 h-40 object-contain rounded-xl border border-slate-200 bg-white p-2"
            />
            <div className="text-sm">
              <p className="text-xs text-slate-500">Network: {active.network}</p>
              <p className="mt-2 font-mono text-sm text-slate-900 break-all bg-slate-50 p-3 rounded-lg border border-slate-200">
                {active.wallet_address}
              </p>
            </div>
          </div>
        </div>
      )}

      <QRForm />

      {archived && archived.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Archived QR history</h2>
          <div className="space-y-2 text-xs text-slate-500">
            {archived.map((a) => (
              <div key={a.id} className="flex items-center gap-3">
                <img
                  src={a.qr_image_url}
                  alt="old"
                  className="w-10 h-10 rounded border border-slate-200 object-contain bg-white"
                />
                <span className="font-mono break-all">{a.wallet_address}</span>
                <span className="ml-auto whitespace-nowrap">
                  {a.archived_at
                    ? new Date(a.archived_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}