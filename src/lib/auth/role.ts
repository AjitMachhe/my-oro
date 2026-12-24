import { createClient } from "@/lib/supabase/server";

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return { supabase, user, profile };
}

export async function requireUser() {
  return await getCurrentUser();
}

export async function requireAdmin() {
  const res = await getCurrentUser();
  if (!res) return null;
  if (res.profile?.role !== "admin") return null;
  return res;
}