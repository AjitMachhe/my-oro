"use client";

import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { createCycle } from "@/lib/admin-actions";

export default function CycleCreateForm() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const res = await createCycle(formData);
    if (res?.error) setError(res.error);
    if (res?.success) setSuccess(res.success);
    setLoading(false);
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-6">
      <h2 className="font-semibold text-slate-900 mb-4">Create a new weekly cycle</h2>
      <form action={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
        <div className="flex-1">
          <label className="block text-sm font-medium text-slate-700">
            Monday (week start)
          </label>
          <input
            name="week_start"
            type="date"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition"
        >
          <CalendarPlus className="w-4 h-4" />
          {loading ? "Creating..." : "Create cycle"}
        </button>
      </form>
      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
      {success && <p className="mt-2 text-xs text-emerald-600">{success}</p>}
    </div>
  );
}