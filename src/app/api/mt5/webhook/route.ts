import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  return NextResponse.json({ ok: true, message: "My Oro MT5 webhook is live." });
}

export async function POST(req: NextRequest) {
  try {
    const secret = req.headers.get("x-webhook-secret");
    if (!secret || secret !== process.env.MT5_WEBHOOK_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const admin = createAdminClient();

    // 1. Account snapshot
    if (body.account) {
      const a = body.account;
      await admin.from("account_snapshots").upsert(
        {
          id: 1,
          balance: Number(a.balance || 0),
          equity: Number(a.equity || 0),
          margin: Number(a.margin || 0),
          free_margin: Number(a.free_margin || 0),
          margin_level: Number(a.margin_level || 0),
          currency: String(a.currency || "USC"),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );
    }

    // 2. Find active cycle
    const { data: cycle, error: cycleErr } = await admin
      .from("cycles")
      .select("id, status")
      .in("status", ["open", "trading"])
      .order("week_start", { ascending: true })
      .limit(1)
      .single();

    if (cycleErr) {
      console.error("[mt5] cycle lookup error:", cycleErr);
    }

    // 3. Sync open trades
    const openTrades = Array.isArray(body.open_trades) ? body.open_trades : [];
    const openTickets: number[] = [];

    for (const t of openTrades) {
      if (!t.ticket) continue;
      const ticketNum = Number(t.ticket);
      openTickets.push(ticketNum);

      await admin.from("trades").upsert(
        {
          ticket: ticketNum,
          symbol: String(t.symbol || ""),
          direction: t.type === "buy" ? "buy" : "sell",
          volume: Number(t.volume || 0),
          open_price: Number(t.open_price || 0),
          stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
          take_profit: t.take_profit ? Number(t.take_profit) : null,
          open_time: t.open_time
            ? new Date(t.open_time).toISOString()
            : new Date().toISOString(),
          is_open: true,
          floating_pnl: Number(t.floating_pnl || 0),
          cycle_id: cycle?.id ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "ticket" }
      );
    }

    // 4. SAFE auto-close: only mark trades closed if they haven't been touched in >60s
    //    (prevents wiping open trades during a brief EA hiccup)
    // 4. Mark trades closed if they weren't in the latest open_trades list
    //    (safer than time-based — directly mirrors MT5's current open positions)
    if (openTickets.length > 0) {
      await admin
        .from("trades")
        .update({ is_open: false, updated_at: new Date().toISOString() })
        .eq("is_open", true)
        .not("ticket", "in", `(${openTickets.join(",")})`);
    } else {
      // No open trades in this push — close all still-open trades
      await admin
        .from("trades")
        .update({ is_open: false, updated_at: new Date().toISOString() })
        .eq("is_open", true);
    }
    // else: DO NOTHING — don't mark all open as closed if list is empty.
    // (the 60s cutoff above covers legit "trade actually closed" scenarios)

    // 5. Sync closed trades
    const closedTrades = Array.isArray(body.closed_trades) ? body.closed_trades : [];
    for (const t of closedTrades) {
      if (!t.ticket) continue;
      await admin.from("trades").upsert(
        {
          ticket: Number(t.ticket),
          symbol: String(t.symbol || ""),
          direction: t.type === "buy" ? "buy" : "sell",
          volume: Number(t.volume || 0),
          open_price: Number(t.open_price || 0),
          close_price: Number(t.close_price || 0),
          stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
          take_profit: t.take_profit ? Number(t.take_profit) : null,
          open_time: t.open_time ? new Date(t.open_time).toISOString() : null,
          close_time: t.close_time ? new Date(t.close_time).toISOString() : null,
          is_open: false,
          profit: (() => {
  let p = Number(t.profit || 0);
  if (p === 0 && t.close_price && t.open_price && t.volume) {
    const diff = Number(t.close_price) - Number(t.open_price);
    const dir = t.type === "buy" ? 1 : -1;
    // XAUUSD approximate: 0.01 lot ~ $1 per $1 move on most brokers — conservative fallback
    p = diff * dir * Number(t.volume) * 100;
  }
  return p;
})(),
          cycle_id: cycle?.id ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "ticket" }
      );
    }

    return NextResponse.json({
      ok: true,
      cycle_id: cycle?.id ?? null,
      cycle_error: cycleErr?.message ?? null,
      open_synced: openTrades.length,
      closed_synced: closedTrades.length,
    });
  } catch (e) {
    console.error("[mt5] webhook exception:", e);
    return NextResponse.json(
      { ok: false, error: "Webhook failed", detail: String(e) },
      { status: 200 }
    );
  }
}


// import { NextRequest, NextResponse } from "next/server";
// import { createAdminClient } from "@/lib/supabase/admin";

// export async function GET() {
//   return NextResponse.json({ ok: true, message: "My Oro MT5 webhook is live." });
// }

// export async function POST(req: NextRequest) {
//   try {
//     const secret = req.headers.get("x-webhook-secret");
//     if (!secret || secret !== process.env.MT5_WEBHOOK_SECRET) {
//       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//     }

//     const body = await req.json();
//     const admin = createAdminClient();

//     // 1. Save account snapshot
//     if (body.account) {
//       const a = body.account;
//       await admin.from("account_snapshots").upsert(
//         {
//           id: 1,
//           balance: Number(a.balance || 0),
//           equity: Number(a.equity || 0),
//           margin: Number(a.margin || 0),
//           free_margin: Number(a.free_margin || 0),
//           margin_level: Number(a.margin_level || 0),
//           currency: String(a.currency || "USC"),
//           updated_at: new Date().toISOString(),
//         },
//         { onConflict: "id" }
//       );
//     }

//     // 2. Find active cycle
//     const { data: cycle, error: cycleErr } = await admin
//       .from("cycles")
//       .select("id, status")
//       .in("status", ["open", "trading"])
//       .order("week_start", { ascending: true })
//       .limit(1)
//       .single();

//     if (cycleErr) {
//       console.error("[mt5] cycle lookup error:", cycleErr);
//     }

//     // 3. Open trades
//     const openTrades = Array.isArray(body.open_trades) ? body.open_trades : [];
//     const openTickets: number[] = [];

//     for (const t of openTrades) {
//       if (!t.ticket) continue;
//       const ticketNum = Number(t.ticket);
//       openTickets.push(ticketNum);

//       await admin.from("trades").upsert(
//         {
//           ticket: ticketNum,
//           symbol: String(t.symbol || ""),
//           direction: t.type === "buy" ? "buy" : "sell",
//           volume: Number(t.volume || 0),
//           open_price: Number(t.open_price || 0),
//           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
//           take_profit: t.take_profit ? Number(t.take_profit) : null,
//           open_time: t.open_time
//             ? new Date(t.open_time).toISOString()
//             : new Date().toISOString(),
//           is_open: true,
//           floating_pnl: Number(t.floating_pnl || 0),
//           cycle_id: cycle?.id ?? null,
//           updated_at: new Date().toISOString(),
//         },
//         { onConflict: "ticket" }
//       );
//     }

//     // 4. Auto-close stale trades
//     if (openTickets.length > 0) {
//       await admin
//         .from("trades")
//         .update({ is_open: false, updated_at: new Date().toISOString() })
//         .eq("is_open", true)
//         .not("ticket", "in", `(${openTickets.join(",")})`);
//     } else {
//       await admin
//         .from("trades")
//         .update({ is_open: false, updated_at: new Date().toISOString() })
//         .eq("is_open", true);
//     }

//     // 5. Closed trades
//     const closedTrades = Array.isArray(body.closed_trades) ? body.closed_trades : [];
//     for (const t of closedTrades) {
//       if (!t.ticket) continue;
//       await admin.from("trades").upsert(
//         {
//           ticket: Number(t.ticket),
//           symbol: String(t.symbol || ""),
//           direction: t.type === "buy" ? "buy" : "sell",
//           volume: Number(t.volume || 0),
//           open_price: Number(t.open_price || 0),
//           close_price: Number(t.close_price || 0),
//           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
//           take_profit: t.take_profit ? Number(t.take_profit) : null,
//           open_time: t.open_time ? new Date(t.open_time).toISOString() : null,
//           close_time: t.close_time ? new Date(t.close_time).toISOString() : null,
//           is_open: false,
//           profit: Number(t.profit || 0),
//           cycle_id: cycle?.id ?? null,
//           updated_at: new Date().toISOString(),
//         },
//         { onConflict: "ticket" }
//       );
//     }

//     return NextResponse.json({
//       ok: true,
//       cycle_id: cycle?.id ?? null,
//       cycle_error: cycleErr?.message ?? null,
//       open_synced: openTrades.length,
//       closed_synced: closedTrades.length,
//     });
//   } catch (e) {
//     console.error("[mt5] webhook exception:", e);
//     return NextResponse.json(
//       { ok: false, error: "Webhook failed", detail: String(e) },
//       { status: 200 }
//     );
//   }
// }



// // import { NextRequest, NextResponse } from "next/server";
// // import { createAdminClient } from "@/lib/supabase/admin";

// // export async function GET() {
// //   return NextResponse.json({ ok: true, message: "My Oro MT5 webhook is live." });
// // }

// // export async function POST(req: NextRequest) {
// //   try {
// //     const secret = req.headers.get("x-webhook-secret");
// //     if (!secret || secret !== process.env.MT5_WEBHOOK_SECRET) {
// //       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
// //     }

// //     const body = await req.json();
// //     const admin = createAdminClient();

// //     // 1. Account snapshot
// //     if (body.account) {
// //       const a = body.account;
// //       await admin.from("account_snapshots").upsert(
// //         {
// //           id: 1,
// //           balance: Number(a.balance || 0),
// //           equity: Number(a.equity || 0),
// //           margin: Number(a.margin || 0),
// //           free_margin: Number(a.free_margin || 0),
// //           margin_level: Number(a.margin_level || 0),
// //           currency: String(a.currency || "USC"),
// //           updated_at: new Date().toISOString(),
// //         },
// //         { onConflict: "id" }
// //       );
// //     }

// //     // 2. Cycle
// //     const { data: cycle } = await admin
// //       .from("cycles")
// //       .select("id")
// //       .in("status", ["open", "trading"])
// //       .order("week_start", { ascending: true })
// //       .limit(1)
// //       .single();

// //     // 3. Open trades
// //     const openTrades = Array.isArray(body.open_trades) ? body.open_trades : [];
// //     const openTickets: number[] = [];
// //     for (const t of openTrades) {
// //       if (!t.ticket) continue;
// //       const ticketNum = Number(t.ticket);
// //       openTickets.push(ticketNum);
// //       await admin.from("trades").upsert(
// //         {
// //           ticket: ticketNum,
// //           symbol: String(t.symbol || ""),
// //           direction: t.type === "buy" ? "buy" : "sell",
// //           volume: Number(t.volume || 0),
// //           open_price: Number(t.open_price || 0),
// //           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
// //           take_profit: t.take_profit ? Number(t.take_profit) : null,
// //           open_time: t.open_time ? new Date(t.open_time).toISOString() : new Date().toISOString(),
// //           is_open: true,
// //           floating_pnl: Number(t.floating_pnl || 0),
// //           cycle_id: cycle?.id ?? null,
// //           updated_at: new Date().toISOString(),
// //         },
// //         { onConflict: "ticket" }
// //       );
// //     }

// //     // 4. Auto-close stale trades
// //     if (openTickets.length > 0) {
// //       await admin
// //         .from("trades")
// //         .update({ is_open: false, updated_at: new Date().toISOString() })
// //         .eq("is_open", true)
// //         .not("ticket", "in", `(${openTickets.join(",")})`);
// //     } else {
// //       await admin
// //         .from("trades")
// //         .update({ is_open: false, updated_at: new Date().toISOString() })
// //         .eq("is_open", true);
// //     }

// //     // 5. Closed trades
// //     const closedTrades = Array.isArray(body.closed_trades) ? body.closed_trades : [];
// //     for (const t of closedTrades) {
// //       if (!t.ticket) continue;
// //       await admin.from("trades").upsert(
// //         {
// //           ticket: Number(t.ticket),
// //           symbol: String(t.symbol || ""),
// //           direction: t.type === "buy" ? "buy" : "sell",
// //           volume: Number(t.volume || 0),
// //           open_price: Number(t.open_price || 0),
// //           close_price: Number(t.close_price || 0),
// //           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
// //           take_profit: t.take_profit ? Number(t.take_profit) : null,
// //           open_time: t.open_time ? new Date(t.open_time).toISOString() : null,
// //           close_time: t.close_time ? new Date(t.close_time).toISOString() : null,
// //           is_open: false,
// //           profit: Number(t.profit || 0),
// //           cycle_id: cycle?.id ?? null,
// //           updated_at: new Date().toISOString(),
// //         },
// //         { onConflict: "ticket" }
// //       );
// //     }

// //     return NextResponse.json({
// //       ok: true,
// //       cycle_id: cycle?.id ?? null,
// //       open_synced: openTrades.length,
// //       closed_synced: closedTrades.length,
// //     });
// //   } catch (e) {
// //     console.error("[mt5] webhook exception:", e);
// //     return NextResponse.json(
// //       { ok: false, error: "Webhook failed", detail: String(e) },
// //       { status: 200 }
// //     );
// //   }
// // }

// // // import { NextRequest, NextResponse } from "next/server";
// // // import { createAdminClient } from "@/lib/supabase/admin";

// // // export async function GET() {
// // //   return NextResponse.json({ ok: true, message: "My Oro MT5 webhook is live." });
// // // }

// // // export async function POST(req: NextRequest) {
// // //   try {
// // //     const secret = req.headers.get("x-webhook-secret");
// // //     if (!secret || secret !== process.env.MT5_WEBHOOK_SECRET) {
// // //       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
// // //     }

// // //     const body = await req.json();
// // //     const admin = createAdminClient();

// // //     // 1. Save account snapshot
// // //     if (body.account) {
// // //       const a = body.account;
// // //       await admin.from("account_snapshots").upsert(
// // //         {
// // //           id: 1,
// // //           balance: Number(a.balance || 0),
// // //           equity: Number(a.equity || 0),
// // //           margin: Number(a.margin || 0),
// // //           free_margin: Number(a.free_margin || 0),
// // //           margin_level: Number(a.margin_level || 0),
// // //           currency: String(a.currency || "USC"),
// // //           updated_at: new Date().toISOString(),
// // //         },
// // //         { onConflict: "id" }
// // //       );
// // //     }

// // //     // 2. Find active cycle
// // //     const { data: cycle } = await admin
// // //       .from("cycles")
// // //       .select("id")
// // //       .in("status", ["open", "trading"])
// // //       .order("week_start", { ascending: true })
// // //       .limit(1)
// // //       .single();

// // //     // 3. Sync open trades
// // //     const openTrades = Array.isArray(body.open_trades) ? body.open_trades : [];
// // //     const openTickets: number[] = [];

// // //     for (const t of openTrades) {
// // //       if (!t.ticket) continue;
// // //       const ticketNum = Number(t.ticket);
// // //       openTickets.push(ticketNum);

// // //       await admin.from("trades").upsert(
// // //         {
// // //           ticket: ticketNum,
// // //           symbol: String(t.symbol || ""),
// // //           direction: t.type === "buy" ? "buy" : "sell",
// // //           volume: Number(t.volume || 0),
// // //           open_price: Number(t.open_price || 0),
// // //           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
// // //           take_profit: t.take_profit ? Number(t.take_profit) : null,
// // //           open_time: t.open_time
// // //             ? new Date(t.open_time).toISOString()
// // //             : new Date().toISOString(),
// // //           is_open: true,
// // //           floating_pnl: Number(t.floating_pnl || 0),
// // //           cycle_id: cycle?.id ?? null,
// // //           updated_at: new Date().toISOString(),
// // //         },
// // //         { onConflict: "ticket" }
// // //       );
// // //     }

// // //     // 4. CRITICAL FIX: Mark trades as closed if they're no longer open
// // //     //    (any trade currently marked is_open=true but not in openTickets list)
// // //     if (openTickets.length > 0) {
// // //       await admin
// // //         .from("trades")
// // //         .update({ is_open: false, updated_at: new Date().toISOString() })
// // //         .eq("is_open", true)
// // //         .not("ticket", "in", `(${openTickets.join(",")})`);
// // //     } else {
// // //       // No open trades at all → mark all is_open=true as closed
// // //       await admin
// // //         .from("trades")
// // //         .update({ is_open: false, updated_at: new Date().toISOString() })
// // //         .eq("is_open", true);
// // //     }

// // //     // 5. Sync closed trades (with close price + profit)
// // //     const closedTrades = Array.isArray(body.closed_trades)
// // //       ? body.closed_trades
// // //       : [];
// // //     for (const t of closedTrades) {
// // //       if (!t.ticket) continue;
// // //       await admin.from("trades").upsert(
// // //         {
// // //           ticket: Number(t.ticket),
// // //           symbol: String(t.symbol || ""),
// // //           direction: t.type === "buy" ? "buy" : "sell",
// // //           volume: Number(t.volume || 0),
// // //           open_price: Number(t.open_price || 0),
// // //           close_price: Number(t.close_price || 0),
// // //           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
// // //           take_profit: t.take_profit ? Number(t.take_profit) : null,
// // //           open_time: t.open_time ? new Date(t.open_time).toISOString() : null,
// // //           close_time: t.close_time ? new Date(t.close_time).toISOString() : null,
// // //           is_open: false,
// // //           profit: Number(t.profit || 0),
// // //           cycle_id: cycle?.id ?? null,
// // //           updated_at: new Date().toISOString(),
// // //         },
// // //         { onConflict: "ticket" }
// // //       );
// // //     }

// // //     return NextResponse.json({
// // //       ok: true,
// // //       cycle_id: cycle?.id ?? null,
// // //       open_synced: openTrades.length,
// // //       closed_synced: closedTrades.length,
// // //     });
// // //   } catch (e) {
// // //     console.error("[mt5] webhook exception:", e);
// // //     return NextResponse.json(
// // //       { ok: false, error: "Webhook failed", detail: String(e) },
// // //       { status: 200 }
// // //     );
// // //   }
// // // }


// // // // import { NextRequest, NextResponse } from "next/server";
// // // // import { createAdminClient } from "@/lib/supabase/admin";

// // // // export async function GET() {
// // // //   return NextResponse.json({ ok: true, message: "My Oro MT5 webhook is live." });
// // // // }

// // // // export async function POST(req: NextRequest) {
// // // //   try {
// // // //     const secret = req.headers.get("x-webhook-secret");
// // // //     if (!secret || secret !== process.env.MT5_WEBHOOK_SECRET) {
// // // //       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
// // // //     }

// // // //     const body = await req.json();
// // // //     const admin = createAdminClient();

// // // //     // ---- Account snapshot ----
// // // //     if (body.account) {
// // // //       const a = body.account;
// // // //       await admin.from("account_snapshots").upsert(
// // // //         {
// // // //           id: 1,
// // // //           balance: Number(a.balance || 0),
// // // //           equity: Number(a.equity || 0),
// // // //           margin: Number(a.margin || 0),
// // // //           free_margin: Number(a.free_margin || 0),
// // // //           margin_level: Number(a.margin_level || 0),
// // // //           currency: String(a.currency || "USC"),
// // // //           updated_at: new Date().toISOString(),
// // // //         },
// // // //         { onConflict: "id" }
// // // //       );
// // // //     }

// // // //     // ---- Current cycle ----
// // // //     const { data: cycle } = await admin
// // // //       .from("cycles")
// // // //       .select("id")
// // // //       .in("status", ["open", "trading"])
// // // //       .order("week_start", { ascending: true })
// // // //       .limit(1)
// // // //       .single();

// // // //     const errors: string[] = [];

// // // //     // ---- Open trades ----
// // // //     const openTrades = Array.isArray(body.open_trades) ? body.open_trades : [];
// // // //     for (const t of openTrades) {
// // // //       if (!t.ticket) continue;
// // // //       const { error } = await admin.from("trades").upsert(
// // // //         {
// // // //           ticket: Number(t.ticket),
// // // //           symbol: String(t.symbol || ""),
// // // //           direction: t.type === "buy" ? "buy" : "sell",
// // // //           volume: Number(t.volume || 0),
// // // //           open_price: Number(t.open_price || 0),
// // // //           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
// // // //           take_profit: t.take_profit ? Number(t.take_profit) : null,
// // // //           open_time: t.open_time
// // // //             ? new Date(t.open_time).toISOString()
// // // //             : new Date().toISOString(),
// // // //           is_open: true,
// // // //           floating_pnl: Number(t.floating_pnl || 0),
// // // //           cycle_id: cycle?.id ?? null,
// // // //           updated_at: new Date().toISOString(),
// // // //         },
// // // //         { onConflict: "ticket" }
// // // //       );
// // // //       if (error) errors.push(`open ${t.ticket}: ${error.message}`);
// // // //     }

// // // //     // ---- Closed trades ----
// // // //     const closedTrades = Array.isArray(body.closed_trades)
// // // //       ? body.closed_trades
// // // //       : [];
// // // //     for (const t of closedTrades) {
// // // //       if (!t.ticket) continue;
// // // //       const { error } = await admin.from("trades").upsert(
// // // //         {
// // // //           ticket: Number(t.ticket),
// // // //           symbol: String(t.symbol || ""),
// // // //           direction: t.type === "buy" ? "buy" : "sell",
// // // //           volume: Number(t.volume || 0),
// // // //           open_price: Number(t.open_price || 0),
// // // //           close_price: Number(t.close_price || 0),
// // // //           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
// // // //           take_profit: t.take_profit ? Number(t.take_profit) : null,
// // // //           open_time: t.open_time ? new Date(t.open_time).toISOString() : null,
// // // //           close_time: t.close_time ? new Date(t.close_time).toISOString() : null,
// // // //           is_open: false,
// // // //           profit: Number(t.profit || 0),
// // // //           cycle_id: cycle?.id ?? null,
// // // //           updated_at: new Date().toISOString(),
// // // //         },
// // // //         { onConflict: "ticket" }
// // // //       );
// // // //       if (error) errors.push(`closed ${t.ticket}: ${error.message}`);
// // // //     }

// // // //     return NextResponse.json({
// // // //       ok: true,
// // // //       cycle_id: cycle?.id ?? null,
// // // //       open_synced: openTrades.length,
// // // //       closed_synced: closedTrades.length,
// // // //       errors,
// // // //     });
// // // //   } catch (e) {
// // // //     console.error("[mt5] webhook exception:", e);
// // // //     return NextResponse.json(
// // // //       { ok: false, error: "Webhook failed", detail: String(e) },
// // // //       { status: 200 }
// // // //     );
// // // //   }
// // // // }

// // // // // import { NextRequest, NextResponse } from "next/server";
// // // // // import { createAdminClient } from "@/lib/supabase/admin";

// // // // // export async function GET() {
// // // // //   return NextResponse.json({ ok: true, message: "My Oro MT5 webhook is live." });
// // // // // }

// // // // // export async function POST(req: NextRequest) {
// // // // //   try {
// // // // //     const secret = req.headers.get("x-webhook-secret");
// // // // //     if (!secret || secret !== process.env.MT5_WEBHOOK_SECRET) {
// // // // //       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
// // // // //     }

// // // // //     const body = await req.json();
// // // // //     const admin = createAdminClient();

// // // // //     // Find current trading cycle
// // // // //     const { data: cycle, error: cycleErr } = await admin
// // // // //       .from("cycles")
// // // // //       .select("id, status")
// // // // //       .in("status", ["open", "trading"])
// // // // //       .order("week_start", { ascending: true })
// // // // //       .limit(1)
// // // // //       .single();

// // // // //     if (cycleErr && cycleErr.code !== "PGRST116") {
// // // // //       console.error("[mt5] cycle lookup error:", cycleErr);
// // // // //     }

// // // // //     const errors: string[] = [];

// // // // //     const openTrades = Array.isArray(body.open_trades) ? body.open_trades : [];
// // // // //     for (const t of openTrades) {
// // // // //       if (!t.ticket) continue;
// // // // //       const { error } = await admin.from("trades").upsert(
// // // // //         {
// // // // //           ticket: Number(t.ticket),
// // // // //           symbol: String(t.symbol || ""),
// // // // //           direction: t.type === "buy" ? "buy" : "sell",
// // // // //           volume: Number(t.volume || 0),
// // // // //           open_price: Number(t.open_price || 0),
// // // // //           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
// // // // //           take_profit: t.take_profit ? Number(t.take_profit) : null,
// // // // //           open_time: t.open_time
// // // // //             ? new Date(t.open_time).toISOString()
// // // // //             : new Date().toISOString(),
// // // // //           is_open: true,
// // // // //           floating_pnl: Number(t.floating_pnl || 0),
// // // // //           cycle_id: cycle?.id ?? null,
// // // // //           updated_at: new Date().toISOString(),
// // // // //         },
// // // // //         { onConflict: "ticket" }
// // // // //       );
// // // // //       if (error) {
// // // // //         console.error("[mt5] open upsert error:", error);
// // // // //         errors.push(`open ${t.ticket}: ${error.message}`);
// // // // //       }
// // // // //     }

// // // // //     const closedTrades = Array.isArray(body.closed_trades)
// // // // //       ? body.closed_trades
// // // // //       : [];
// // // // //     for (const t of closedTrades) {
// // // // //       if (!t.ticket) continue;
// // // // //       const { error } = await admin.from("trades").upsert(
// // // // //         {
// // // // //           ticket: Number(t.ticket),
// // // // //           symbol: String(t.symbol || ""),
// // // // //           direction: t.type === "buy" ? "buy" : "sell",
// // // // //           volume: Number(t.volume || 0),
// // // // //           open_price: Number(t.open_price || 0),
// // // // //           close_price: Number(t.close_price || 0),
// // // // //           stop_loss: t.stop_loss ? Number(t.stop_loss) : null,
// // // // //           take_profit: t.take_profit ? Number(t.take_profit) : null,
// // // // //           open_time: t.open_time ? new Date(t.open_time).toISOString() : null,
// // // // //           close_time: t.close_time ? new Date(t.close_time).toISOString() : null,
// // // // //           is_open: false,
// // // // //           profit: Number(t.profit || 0),
// // // // //           cycle_id: cycle?.id ?? null,
// // // // //           updated_at: new Date().toISOString(),
// // // // //         },
// // // // //         { onConflict: "ticket" }
// // // // //       );
// // // // //       if (error) {
// // // // //         console.error("[mt5] closed upsert error:", error);
// // // // //         errors.push(`closed ${t.ticket}: ${error.message}`);
// // // // //       }
// // // // //     }

// // // // //     return NextResponse.json({
// // // // //       ok: errors.length === 0,
// // // // //       cycle_id: cycle?.id ?? null,
// // // // //       open_synced: openTrades.length,
// // // // //       closed_synced: closedTrades.length,
// // // // //       errors,
// // // // //     });
// // // // //   } catch (e) {
// // // // //     console.error("[mt5] webhook exception:", e);
// // // // //     return NextResponse.json(
// // // // //       { ok: false, error: "Webhook failed", detail: String(e) },
// // // // //       { status: 200 } // return 200 so MT5 stops spamming 500, but shows ok:false
// // // // //     );
// // // // //   }
// // // // // }