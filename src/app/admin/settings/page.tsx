import { requireAdmin } from "@/lib/auth/role";

export default async function AdminSettingsPage() {
  const res = await requireAdmin();
  if (!res) return null;
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">
      Settings panel coming in Step 7B.
    </div>
  );
}