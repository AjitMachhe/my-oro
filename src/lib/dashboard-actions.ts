"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function uploadDeposit(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in." };

  const amount = Number(formData.get("amount") || 0);
  const txHash = String(formData.get("tx_hash") || "").trim();
  const file = formData.get("screenshot") as File | null;

  if (!amount || amount < 100) return { error: "Minimum deposit is 100 USDT." };
  if (amount % 100 !== 0) return { error: "Amount must be in multiples of 100." };
  if (!file || file.size === 0) return { error: "Please upload the payment screenshot." };
  if (!file.type.startsWith("image/")) return { error: "Screenshot must be an image." };
  if (file.size > 5 * 1024 * 1024) return { error: "Image must be under 5 MB." };

  // Upload screenshot to Supabase Storage bucket `screenshots`
  const ext = file.name.split(".").pop() || "png";
  const path = `${user.id}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("screenshots")
    .upload(path, file, { contentType: file.type });

  if (uploadError) return { error: `Upload failed: ${uploadError.message}` };

  const { data: signed } = await supabase.storage
    .from("screenshots")
    .createSignedUrl(path, 60 * 60 * 24 * 365);

  const screenshotUrl = signed?.signedUrl || path;

  const { error } = await supabase.from("deposits").insert({
    user_id: user.id,
    amount,
    tx_hash: txHash || null,
    screenshot_url: screenshotUrl,
    status: "pending",
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/deposit");
  revalidatePath("/dashboard/history");
  return {
    success:
      "Deposit submitted! Status: Pending admin approval — will be added on Monday.",
  };
}

export async function createWithdrawal(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in." };

  const amount = Number(formData.get("amount") || 0);
  const wallet = String(formData.get("wallet_address") || "").trim();

  if (!amount || amount <= 0) return { error: "Enter a valid amount." };
  if (!wallet) return { error: "Add your BEP20 wallet address in Profile first." };

  // Check the user's current balance for the latest active cycle
  const { data: bal } = await supabase
    .from("user_balances")
    .select("balance")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .single();

  const available = Number(bal?.balance || 0);
  if (amount > available) {
    return {
      error: `Amount exceeds your available balance (${available.toFixed(2)} USDT).`,
    };
  }

  const { error } = await supabase.from("withdrawals").insert({
    user_id: user.id,
    amount,
    wallet_address: wallet,
    status: "pending",
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/withdraw");
  revalidatePath("/dashboard/history");
  return {
    success:
      "Withdrawal requested. Payouts happen Friday end of day (IST) in USDT (BEP20).",
  };
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in." };

  const fullName = String(formData.get("full_name") || "").trim();
  const wallet = String(formData.get("bep20_wallet") || "").trim();

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, bep20_wallet: wallet || null })
    .eq("id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/withdraw");
  return { success: "Profile updated." };
}