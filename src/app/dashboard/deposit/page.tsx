import { QrCode } from "lucide-react";
import { requireUser } from "@/lib/auth/role";
import DepositForm from "./DepositForm";
import CopyButton from "@/components/CopyButton";

export default async function DepositPage() {
  const res = await requireUser();
  if (!res) return null;
  const { supabase } = res;

  const { data: qr } = await supabase
    .from("qr_configs")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Deposit USDT (BEP20)</h1>
        <p className="text-slate-500 text-sm mt-1">
          Send USDT on the BEP20 network, then upload your payment screenshot below.
        </p>
      </div>

      {/* QR + Wallet */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <QrCode className="w-5 h-5 text-indigo-600" />
          <h2 className="font-semibold text-slate-900">Send USDT to this wallet</h2>
        </div>

        {!qr ? (
          <p className="text-sm text-slate-500">
            Deposit address not configured yet. Please contact admin.
          </p>
        ) : (
          <div className="flex flex-col sm:flex-row gap-8 items-start">
            {qr.qr_image_url && (
              <div className="p-3 rounded-2xl border border-slate-200 bg-white shadow-sm mx-auto sm:mx-0">
                <img
                  src={qr.qr_image_url}
                  alt="BEP20 QR code"
                  className="w-64 h-64 sm:w-72 sm:h-72 object-contain rounded-xl"
                />
              </div>
            )}
            <div className="flex-1 w-full">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs uppercase text-slate-500 font-semibold">
                  {qr.network} Address
                </p>
                <CopyButton text={qr.wallet_address} label="Copy address" />
              </div>
              <p className="mt-1 font-mono text-sm text-slate-900 break-all bg-slate-50 rounded-lg p-3 border border-slate-200">
                {qr.wallet_address}
              </p>
              <p className="text-xs text-slate-500 mt-3">
                ⚠️ Send only USDT on BEP20. Sending on other networks may result in loss of funds.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Upload form */}
      <DepositForm />
    </div>
  );
}