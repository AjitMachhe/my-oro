"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  depositApprovedHtml,
  profitCreditedHtml,
  sendEmail,
  withdrawalPaidHtml,
} from "@/lib/email";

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

  // Send email
  const { data: userProfile } = await supabase
    .from("profiles")
    .select("email, full_name")
    .eq("id", deposit.user_id)
    .single();
  if (userProfile?.email) {
    await sendEmail({
      to: userProfile.email,
      subject: "Your My Oro deposit is approved",
      html: depositApprovedHtml(
        Number(deposit.amount),
        userProfile.full_name || ""
      ),
    });
  }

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

export async function markWithdrawalPaid(
  withdrawalId: string,
  txHash: string
) {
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

  // Send email
  const { data: userProfile } = await supabase
    .from("profiles")
    .select("email, full_name")
    .eq("id", w.user_id)
    .single();
  if (userProfile?.email) {
    await sendEmail({
      to: userProfile.email,
      subject: "Your My Oro withdrawal is paid",
      html: withdrawalPaidHtml(
        Number(w.amount),
        txHash || "",
        userProfile.full_name || ""
      ),
    });
  }

  revalidatePath("/admin/withdrawals");
  revalidatePath("/admin/users");
  return { success: "Withdrawal marked paid." };
}

export async function rejectWithdrawal(
  withdrawalId: string,
  reason: string
) {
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
  if (!file || file.size === 0)
    return { error: "Please choose a QR image file." };
  if (!file.type.startsWith("image/"))
    return { error: "QR must be an image file." };
  if (file.size > 5 * 1024 * 1024)
    return { error: "Image must be under 5 MB." };

  const ext = file.name.split(".").pop() || "png";
  const path = `qr-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("qr")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError)
    return { error: `Upload failed: ${uploadError.message}` };

  const { data: pub } = supabase.storage.from("qr").getPublicUrl(path);
  const publicUrl = pub.publicUrl;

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

// ===================== SETTINGS =====================

export async function saveSiteSettings(formData: FormData) {
  const { supabase, adminId } = await requireAdminOrThrow();

  const show_symbol = formData.get("show_symbol") === "on";
  const show_time = formData.get("show_time") === "on";
  const show_type = formData.get("show_type") === "on";
  const show_volume = formData.get("show_volume") === "on";
  const show_prices = formData.get("show_prices") === "on";
  const show_sl = formData.get("show_sl") === "on";
  const show_tp = formData.get("show_tp") === "on";
  const show_close_price = formData.get("show_close_price") === "on";
  const show_profit = formData.get("show_profit") === "on";
  const show_ticket = formData.get("show_ticket") === "on";
  const test_mode = formData.get("test_mode") === "on";
  const disclaimer_text = String(formData.get("disclaimer_text") || "").trim();

  const { error } = await supabase
    .from("site_settings")
    .update({
      show_symbol,
      show_time,
      show_type,
      show_volume,
      show_prices,
      show_sl,
      show_tp,
      show_close_price,
      show_profit,
      show_ticket,
      test_mode,
      disclaimer_text,
      updated_by: adminId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "settings_updated",
    target_table: "site_settings",
    reason: "Updated site settings",
    after_data: {
      show_symbol,
      show_time,
      show_type,
      show_volume,
      show_prices,
      show_sl,
      show_tp,
      show_close_price,
      show_profit,
      show_ticket,
      test_mode,
    },
  });

  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { success: "Settings saved." };
}

// ===================== REFERRAL SETTINGS =====================

export async function saveReferralSettings(formData: FormData) {
  const { supabase, adminId } = await requireAdminOrThrow();
  const pct = Number(formData.get("profit_share_pct") || 0);
  const is_active = formData.get("is_active") === "on";

  if (pct < 0 || pct > 30)
    return { error: "Enter a percentage between 0 and 30." };

  const { error } = await supabase
    .from("referral_settings")
    .update({
      profit_share_pct: pct,
      is_active,
      updated_by: adminId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "referral_settings_updated",
    target_table: "referral_settings",
    reason: `Set ${pct}% (active=${is_active})`,
    after_data: { pct, is_active },
  });

  revalidatePath("/admin/settings");
  return { success: `Referral set to ${pct}% (${is_active ? "on" : "off"}).` };
}

// ===================== BALANCE ADJUST =====================

export async function adjustUserBalance(formData: FormData) {
  const { supabase, adminId } = await requireAdminOrThrow();

  const userId = String(formData.get("user_id") || "").trim();
  const amount = Number(formData.get("amount") || 0);
  const reason = String(formData.get("reason") || "").trim();

  if (!userId) return { error: "User required." };
  if (!amount || Number.isNaN(amount))
    return { error: "Enter a valid amount (can be negative)." };
  if (!reason) return { error: "Reason is mandatory." };

  const { data: latestCycle } = await supabase
    .from("cycles")
    .select("id")
    .order("week_start", { ascending: false })
    .limit(1)
    .single();

  const { data: bal } = await supabase
    .from("user_balances")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .single();

  const before = Number(bal?.balance || 0);
  const after = before + amount;

  if (bal) {
    const newPrincipal = Math.max(0, Number(bal.principal) + amount);
    await supabase
      .from("user_balances")
      .update({
        balance: after,
        principal: newPrincipal,
        updated_at: new Date().toISOString(),
      })
      .eq("id", bal.id);
  } else if (latestCycle) {
    await supabase.from("user_balances").insert({
      user_id: userId,
      cycle_id: latestCycle.id,
      principal: Math.max(0, amount),
      balance: after,
      status: "active",
    });
  } else {
    return { error: "No cycle exists. Create a cycle first." };
  }

  await supabase.from("balance_adjustments").insert({
    user_id: userId,
    cycle_id: bal?.cycle_id ?? latestCycle?.id ?? null,
    amount,
    reason,
    before_balance: before,
    after_balance: after,
    admin_id: adminId,
  });

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "balance_adjusted",
    target_table: "user_balances",
    target_id: userId,
    reason,
    before_data: { balance: before },
    after_data: { balance: after, delta: amount },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/audit");
  return {
    success: `Balance updated: ${before.toFixed(2)} → ${after.toFixed(2)}`,
  };
}

// ===================== CYCLES =====================

export async function createCycle(formData: FormData) {
  const { supabase, adminId } = await requireAdminOrThrow();

  const weekStartStr = String(formData.get("week_start") || "").trim();
  if (!weekStartStr) return { error: "Week start (Monday) date required." };

  const weekStart = new Date(weekStartStr);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 4); // Friday

  const startISO = weekStart.toISOString().slice(0, 10);
  const endISO = weekEnd.toISOString().slice(0, 10);

  const { data: existing } = await supabase
    .from("cycles")
    .select("id")
    .eq("week_start", startISO)
    .single();
  if (existing) return { error: "A cycle already exists for this Monday." };

  const { error } = await supabase.from("cycles").insert({
    week_start: startISO,
    week_end: endISO,
    status: "open",
  });
  if (error) return { error: error.message };

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "cycle_created",
    target_table: "cycles",
    reason: `Created cycle ${startISO} → ${endISO}`,
  });

  revalidatePath("/admin/cycles");
  return { success: `Cycle created: ${startISO} → ${endISO}` };
}

export async function addMondayDeposits(cycleId: string) {
  const { supabase, adminId } = await requireAdminOrThrow();

  const { data: cycle } = await supabase
    .from("cycles")
    .select("*")
    .eq("id", cycleId)
    .single();
  if (!cycle) return { error: "Cycle not found." };
  if (cycle.status === "settled") return { error: "Cycle already settled." };

  const { data: pendingApproved } = await supabase
    .from("deposits")
    .select("*")
    .eq("status", "approved")
    .is("cycle_id", null);

  if (!pendingApproved || pendingApproved.length === 0) {
    const { data: allBal } = await supabase
      .from("user_balances")
      .select("principal, status")
      .eq("cycle_id", cycleId);
    const total = (allBal || []).reduce(
      (s, b) => s + (b.status === "active" ? Number(b.principal) : 0),
      0
    );
    await supabase
      .from("cycles")
      .update({ total_pool: total, status: "trading" })
      .eq("id", cycleId);
    revalidatePath("/admin/cycles");
    return { success: `No new deposits. Pool total: ${total.toFixed(2)} USDT.` };
  }

  for (const dep of pendingApproved) {
    await supabase
      .from("deposits")
      .update({ cycle_id: cycleId })
      .eq("id", dep.id);

    const { data: existing } = await supabase
      .from("user_balances")
      .select("*")
      .eq("user_id", dep.user_id)
      .eq("cycle_id", cycleId)
      .single();

    if (existing) {
      await supabase
        .from("user_balances")
        .update({
          principal: Number(existing.principal) + Number(dep.amount),
          balance: Number(existing.balance) + Number(dep.amount),
          status: "active",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      await supabase.from("user_balances").insert({
        user_id: dep.user_id,
        cycle_id: cycleId,
        principal: Number(dep.amount),
        balance: Number(dep.amount),
        status: "active",
      });
    }
  }

  const { data: allBal } = await supabase
    .from("user_balances")
    .select("principal, status")
    .eq("cycle_id", cycleId);
  const total = (allBal || []).reduce(
    (s, b) => s + (b.status === "active" ? Number(b.principal) : 0),
    0
  );

  await supabase
    .from("cycles")
    .update({ total_pool: total, status: "trading" })
    .eq("id", cycleId);

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "monday_deposits_added",
    target_table: "cycles",
    target_id: cycleId,
    reason: `${pendingApproved.length} deposits added. Pool: ${total.toFixed(2)}`,
  });

  revalidatePath("/admin/cycles");
  revalidatePath("/admin");
  return {
    success: `Added ${
      pendingApproved.length
    } deposits. Pool total: ${total.toFixed(2)} USDT.`,
  };
}

export async function previewSettlement(cycleId: string) {
  const { supabase } = await requireAdminOrThrow();

  const { data: cycle } = await supabase
    .from("cycles")
    .select("*")
    .eq("id", cycleId)
    .single();
  if (!cycle) return { error: "Cycle not found." };

  const { data: balances } = await supabase
    .from("user_balances")
    .select("*")
    .eq("cycle_id", cycleId)
    .eq("status", "active");

  const { data: trades } = await supabase
    .from("trades")
    .select("profit, is_open")
    .eq("cycle_id", cycleId);

  const totalPool = (balances || []).reduce(
    (s, b) => s + Number(b.principal),
    0
  );
  const totalProfit = (trades || []).reduce(
    (s, t) => s + (t.is_open ? 0 : Number(t.profit || 0)),
    0
  );

  if (totalPool <= 0) {
    return { error: "Pool is empty. Add deposits first." };
  }

  const profitPct = (totalProfit / totalPool) * 100;
  const isProfit = totalProfit > 0;
  const operatorShare = isProfit ? totalProfit * 0.7 : 0;
  const usersShare = isProfit ? totalProfit * 0.3 : totalProfit;

  const perUser = (balances || []).map((b) => {
    const principal = Number(b.principal);
    const pct = profitPct / 100;
    const userSharePct = isProfit ? 0.3 : 1;
    const userProfit = principal * pct * userSharePct;
    return {
      user_id: b.user_id,
      principal,
      before_balance: Number(b.balance),
      new_balance: principal + userProfit,
      profit: userProfit,
    };
  });

  return {
    preview: {
      cycleId,
      weekStart: cycle.week_start,
      weekEnd: cycle.week_end,
      totalPool,
      totalProfit,
      profitPct,
      operatorShare,
      usersShare,
      perUser,
    },
  };
}

export async function settleFriday(cycleId: string) {
  const { supabase, adminId } = await requireAdminOrThrow();

  const { data: cycle } = await supabase
    .from("cycles")
    .select("*")
    .eq("id", cycleId)
    .single();
  if (!cycle) return { error: "Cycle not found." };
  if (cycle.status === "settled") return { error: "Already settled." };

  const { data: balances } = await supabase
    .from("user_balances")
    .select("*")
    .eq("cycle_id", cycleId)
    .eq("status", "active");

  const { data: trades } = await supabase
    .from("trades")
    .select("profit, is_open")
    .eq("cycle_id", cycleId);

  const totalPool = (balances || []).reduce(
    (s, b) => s + Number(b.principal),
    0
  );
  const totalProfit = (trades || []).reduce(
    (s, t) => s + (t.is_open ? 0 : Number(t.profit || 0)),
    0
  );

  if (totalPool <= 0) return { error: "Pool is empty." };

  const profitPct = (totalProfit / totalPool) * 100;
  const isProfit = totalProfit > 0;
  const operatorShare = isProfit ? totalProfit * 0.7 : 0;
  const usersShare = isProfit ? totalProfit * 0.3 : totalProfit;

  const { data: refSetting } = await supabase
    .from("referral_settings")
    .select("profit_share_pct, is_active")
    .eq("id", 1)
    .single();
  const refPct = refSetting?.is_active
    ? Number(refSetting.profit_share_pct)
    : 0;

  for (const b of balances || []) {
    const principal = Number(b.principal);
    const pct = profitPct / 100;
    const userSharePct = isProfit ? 0.3 : 1;
    let userProfit = principal * pct * userSharePct;

    let referralCut = 0;
    if (userProfit > 0 && refPct > 0) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("referred_by")
        .eq("id", b.user_id)
        .single();
      if (prof?.referred_by) {
        referralCut = userProfit * (refPct / 100);
        userProfit = userProfit - referralCut;

        await supabase.from("referral_earnings").insert({
          referrer_id: prof.referred_by,
          referred_user_id: b.user_id,
          cycle_id: cycleId,
          amount: referralCut,
          status: "pending",
        });
      }
    }

    const newBalance = principal + userProfit;
    await supabase
      .from("user_balances")
      .update({
        profit_share: userProfit,
        balance: newBalance,
        referral_earned: referralCut,
        updated_at: new Date().toISOString(),
      })
      .eq("id", b.id);

    // Send weekly profit email
    const { data: uProfile } = await supabase
      .from("profiles")
      .select("email, full_name")
      .eq("id", b.user_id)
      .single();
    if (uProfile?.email) {
      await sendEmail({
        to: uProfile.email,
        subject: "My Oro weekly cycle settled",
        html: profitCreditedHtml(
          userProfit,
          newBalance,
          uProfile.full_name || ""
        ),
      });
    }
  }

  await supabase
    .from("cycles")
    .update({
      status: "settled",
      total_pool: totalPool,
      total_profit: totalProfit,
      operator_share: operatorShare,
      users_share: usersShare,
      profit_pct: profitPct,
      settled_at: new Date().toISOString(),
      settled_by: adminId,
    })
    .eq("id", cycleId);

  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "cycle_settled",
    target_table: "cycles",
    target_id: cycleId,
    reason: `Settled ${cycle.week_start} → ${cycle.week_end}`,
    after_data: {
      total_pool: totalPool,
      total_profit: totalProfit,
      profit_pct: profitPct,
      operator_share: operatorShare,
      users_share: usersShare,
    },
  });

  revalidatePath("/admin/cycles");
  revalidatePath("/admin");
  return {
    success: `Settled: Pool ${totalPool.toFixed(
      2
    )}, Profit ${totalProfit.toFixed(2)}, Operator ${operatorShare.toFixed(
      2
    )}, Users ${usersShare.toFixed(2)}.`,
  };
}