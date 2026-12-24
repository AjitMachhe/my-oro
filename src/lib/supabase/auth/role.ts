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

  return { user, profile };
}

export async function requireUser() {
  const res = await getCurrentUser();
  if (!res) {
    return null;
  }
  return res;
}

export async function requireAdmin() {
  const res = await getCurrentUser();
  if (!res) return null;
  if (res.profile?.role !== "admin") return null;
  return res;
}