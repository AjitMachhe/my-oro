"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

async function requireAdminOrThrow() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in.");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") throw new Error("Not an admin.");

  return { supabase, adminId: user.id };
}

// ===================== DEPOSITS =====================

export async function approveDeposit(depositId: string) {
  const { supabase, adminId } = await requireAdminOrThrow();

  const { data: deposit, error: readErr } = await supabase
    .from("deposits")
    .select("*")
    .eq("id", depositId)
    .single();
  if (readErr || !deposit) return { error: "Deposit not found." };

  if (deposit.status !== "pending") return { error: "Already reviewed." };

  // Find the next Monday cycle to attach to
  const { data: nextCycle } = await supabase
    .from("cycles")
    .select("id")
    .eq("status", "open")
    .order("week_start", { ascending: true })
    .limit(1)
    .single();

  // Approve deposit
  const { error: updErr } = await supabase
    .from("deposits")
    .update({
      status: "approved",
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      cycle_id: nextCycle?.id ?? null,
    })
    .eq("id", depositId);
  if (updErr) return { error: updErr.message };

  // Add to user_balances for that cycle (create or update)
  if (nextCycle) {
    const { data: existing } = await supabase
      .from("user_balances")
      .select("*")
      .eq("user_id", deposit.user_id)
      .eq("cycle_id", nextCycle.id)
      .single();

    if (existing) {
      const newPrincipal = Number(existing.principal) + Number(deposit.amount);
      const newBalance = Number(existing.balance) + Number(deposit.amount);
      await supabase
        .from("user_balances")
        .update({
          principal: newPrincipal,
          balance: newBalance,
          status: "active",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      await supabase.from("user_balances").insert({
        user_id: deposit.user_id,
        cycle_id: nextCycle.id,
        principal: Number(deposit.amount),
        balance: Number(deposit.amount),
        status: "active",
      });
    }
  }

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "deposit_approved",
    target_table: "deposits",
    target_id: depositId,
    reason: "Approved deposit",
    after_data: { amount: deposit.amount, user_id: deposit.user_id },
  });

  revalidatePath("/admin/deposits");
  revalidatePath("/admin/users");
  return { success: "Deposit approved." };
}

export async function rejectDeposit(depositId: string, reason: string) {
  const { supabase, adminId } = await requireAdminOrThrow();
  if (!reason.trim()) return { error: "Reason is required." };

  const { error } = await supabase
    .from("deposits")
    .update({
      status: "rejected",
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      rejection_reason: reason,
    })
    .eq("id", depositId);
  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "deposit_rejected",
    target_table: "deposits",
    target_id: depositId,
    reason,
  });

  revalidatePath("/admin/deposits");
  return { success: "Deposit rejected." };
}

// ===================== WITHDRAWALS =====================

export async function approveWithdrawal(withdrawalId: string) {
  const { supabase, adminId } = await requireAdminOrThrow();
  const { data: w } = await supabase
    .from("withdrawals")
    .select("*")
    .eq("id", withdrawalId)
    .single();
  if (!w) return { error: "Not found." };
  if (w.status !== "pending") return { error: "Already reviewed." };

  const { error } = await supabase
    .from("withdrawals")
    .update({
      status: "approved",
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", withdrawalId);
  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "withdrawal_approved",
    target_table: "withdrawals",
    target_id: withdrawalId,
    reason: "Approved withdrawal",
  });

  revalidatePath("/admin/withdrawals");
  return { success: "Withdrawal approved." };
}

export async function markWithdrawalPaid(withdrawalId: string, txHash: string) {
  const { supabase, adminId } = await requireAdminOrThrow();
  const { data: w } = await supabase
    .from("withdrawals")
    .select("*")
    .eq("id", withdrawalId)
    .single();
  if (!w) return { error: "Not found." };
  if (w.status === "paid") return { error: "Already paid." };

  // Deduct from latest user balance
  const { data: bal } = await supabase
    .from("user_balances")
    .select("*")
    .eq("user_id", w.user_id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .single();

  if (!bal) return { error: "No balance row found for user." };
  if (Number(w.amount) > Number(bal.balance)) {
    return { error: `Amount exceeds user balance (${bal.balance}).` };
  }

  const newBalance = Number(bal.balance) - Number(w.amount);
  const newPrincipal = Math.max(0, Number(bal.principal) - Number(w.amount));
  const outOfPool = Number(w.amount) > Number(bal.principal);

  await supabase
    .from("user_balances")
    .update({
      balance: newBalance,
      principal: outOfPool ? 0 : newPrincipal,
      status: outOfPool ? "out_of_pool" : "active",
      updated_at: new Date().toISOString(),
    })
    .eq("id", bal.id);

  const { error } = await supabase
    .from("withdrawals")
    .update({
      status: "paid",
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      paid_at: new Date().toISOString(),
      tx_hash: txHash || null,
    })
    .eq("id", withdrawalId);
  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "withdrawal_paid",
    target_table: "withdrawals",
    target_id: withdrawalId,
    reason: `Paid ${w.amount} USDT — tx: ${txHash || "n/a"}`,
    before_data: { balance: bal.balance, principal: bal.principal },
    after_data: { balance: newBalance, out_of_pool: outOfPool },
  });

  revalidatePath("/admin/withdrawals");
  revalidatePath("/admin/users");
  return { success: "Withdrawal marked paid." };
}

export async function rejectWithdrawal(withdrawalId: string, reason: string) {
  const { supabase, adminId } = await requireAdminOrThrow();
  if (!reason.trim()) return { error: "Reason is required." };

  const { error } = await supabase
    .from("withdrawals")
    .update({
      status: "rejected",
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      rejection_reason: reason,
    })
    .eq("id", withdrawalId);
  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "withdrawal_rejected",
    target_table: "withdrawals",
    target_id: withdrawalId,
    reason,
  });

  revalidatePath("/admin/withdrawals");
  return { success: "Withdrawal rejected." };
}

// ===================== QR =====================

export async function saveQR(formData: FormData) {
  const { supabase, adminId } = await requireAdminOrThrow();
  const wallet = String(formData.get("wallet_address") || "").trim();
  const qrUrl = String(formData.get("qr_image_url") || "").trim();
  const network = String(formData.get("network") || "BEP20").trim();

  if (!wallet) return { error: "Wallet address required." };
  if (!qrUrl) return { error: "QR image URL required." };

  // Archive existing active QRs
  await supabase
    .from("qr_configs")
    .update({ is_active: false, archived_at: new Date().toISOString() })
    .eq("is_active", true);

  const { error } = await supabase.from("qr_configs").insert({
    network,
    wallet_address: wallet,
    qr_image_url: qrUrl,
    is_active: true,
    created_by: adminId,
  });
  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "qr_updated",
    target_table: "qr_configs",
    reason: "New QR/wallet set",
    after_data: { wallet, network, qrUrl },
  });

  revalidatePath("/admin/qr");
  revalidatePath("/dashboard/deposit");
  return { success: "QR / wallet updated. Old QR archived." };
}
// ===================== QR UPLOAD (from local file) =====================

export async function saveQRFromFile(formData: FormData) {
  const { supabase, adminId } = await requireAdminOrThrow();

  const wallet = String(formData.get("wallet_address") || "").trim();
  const network = String(formData.get("network") || "BEP20").trim();
  const file = formData.get("qr_file") as File | null;

  if (!wallet) return { error: "Wallet address required." };
  if (!file || file.size === 0) return { error: "Please choose a QR image file." };
  if (!file.type.startsWith("image/")) return { error: "QR must be an image file." };
  if (file.size > 5 * 1024 * 1024) return { error: "Image must be under 5 MB." };

  const ext = file.name.split(".").pop() || "png";
  const path = `qr-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("qr")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) return { error: `Upload failed: ${uploadError.message}` };

  const { data: pub } = supabase.storage.from("qr").getPublicUrl(path);
  const publicUrl = pub.publicUrl;

  // Archive existing active QRs
  await supabase
    .from("qr_configs")
    .update({ is_active: false, archived_at: new Date().toISOString() })
    .eq("is_active", true);

  const { error } = await supabase.from("qr_configs").insert({
    network,
    wallet_address: wallet,
    qr_image_url: publicUrl,
    is_active: true,
    created_by: adminId,
  });
  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "qr_uploaded",
    target_table: "qr_configs",
    reason: "Uploaded QR image from admin panel",
    after_data: { wallet, network, publicUrl },
  });

  revalidatePath("/admin/qr");
  revalidatePath("/dashboard/deposit");
  return { success: "QR image uploaded. Old QR archived." };
}