import { requireAdmin } from "@/lib/auth/role";
import SettingsForm from "./SettingsForm";

export default async function AdminSettingsPage() {
  const res = await requireAdmin();
  if (!res) return null;
  const { supabase } = res;

  const { data: settings } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .single();

  const { data: refSettings } = await supabase
    .from("referral_settings")
    .select("*")
    .eq("id", 1)
    .single();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 text-sm mt-1">
          Control what visitors see on the public home page + risk disclaimer + referral %.
        </p>
      </div>

      <SettingsForm
        initial={{
          show_symbol: settings?.show_symbol ?? true,
          show_time: settings?.show_time ?? true,
          show_type: settings?.show_type ?? true,
          show_volume: settings?.show_volume ?? true,
          show_prices: settings?.show_prices ?? true,
          show_sl: settings?.show_sl ?? true,
          show_tp: settings?.show_tp ?? true,
          show_close_price: settings?.show_close_price ?? true,
          show_profit: settings?.show_profit ?? true,
          show_ticket: settings?.show_ticket ?? true,
          test_mode: settings?.test_mode ?? true,
          disclaimer_text: settings?.disclaimer_text ?? "",
        }}
        referral={{
          profit_share_pct: Number(refSettings?.profit_share_pct ?? 2),
          is_active: refSettings?.is_active ?? true,
        }}
      />
    </div>
  );
}