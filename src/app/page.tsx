import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

async function SettingsTest() {
  const supabase = await createClient();

  const { data: settings, error } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .single();

  if (error) {
    return (
      <div className="mt-6 rounded-lg bg-red-50 border border-red-200 p-4 text-red-700">
        <p className="font-semibold">Connection failed</p>
        <p className="text-sm mt-1">{error.message}</p>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-lg bg-green-50 border border-green-200 p-4 text-green-800">
      <p className="font-semibold">✅ Connected to Supabase</p>
      <p className="text-sm mt-2">
        <span className="font-medium">Disclaimer in DB:</span>{" "}
        {settings?.disclaimer_text}
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-white p-8">
      <div className="max-w-xl w-full rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-indigo-600">My Oro</h1>
        <p className="text-slate-500 mt-1">Step 3 — Supabase connection test</p>
        <Suspense
          fallback={
            <p className="mt-6 text-sm text-slate-500">Loading...</p>
          }
        >
          <SettingsTest />
        </Suspense>
      </div>
    </main>
  );
}