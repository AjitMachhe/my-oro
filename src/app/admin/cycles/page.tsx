import { requireAdmin } from "@/lib/auth/role";
import CycleCreateForm from "./CycleCreateForm";
import CycleCard from "./CycleCard";

export default async function AdminCyclesPage() {
  const res = await requireAdmin();
  if (!res) return null;
  const { supabase } = res;

  const { data: cycles } = await supabase
    .from("cycles")
    .select("*")
    .order("week_start", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Weekly cycles</h1>
        <p className="text-slate-500 text-sm mt-1">
          Create a Monday→Friday cycle, add Monday deposits, and settle Friday (70/30 split).
        </p>
      </div>

      <CycleCreateForm />

      <div className="space-y-4">
        {(cycles || []).length === 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">
            No cycles yet. Create your first Monday cycle above.
          </div>
        )}

        {(cycles || []).map((c) => (
          <CycleCard key={c.id} cycle={c} />
        ))}
      </div>
    </div>
  );
}