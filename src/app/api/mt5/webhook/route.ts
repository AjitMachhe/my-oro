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

    // 3. Collect tickets currently open in MT5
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

    // 4. ATOMIC CLOSE: any trade marked is_open=true in DB but NOT in this
    //    openTickets list → close it (regardless of whether list is empty or not).
    //    This makes DB match MT5's exact state on every push.
    if (openTickets.length > 0) {
      await admin
        .from("trades")
        .update({ is_open: false, updated_at: new Date().toISOString() })
        .eq("is_open", true)
        .not("ticket", "in", `(${openTickets.join(",")})`);
    } else {
      // No open trades in MT5 at all → close every open row in DB
      await admin
        .from("trades")
        .update({ is_open: false, updated_at: new Date().toISOString() })
        .eq("is_open", true);
    }

    // 5. Sync closed trades (real profit + close price + close time)
    const closedTrades = Array.isArray(body.closed_trades) ? body.closed_trades : [];

    for (const t of closedTrades) {
      if (!t.ticket) continue;

      // Profit fallback if EA sent 0 but prices exist

      const profit = Number(t.profit || 0);
// Debug log to catch 0-profit issue
if (profit === 0) {
  console.warn("[mt5] closed trade with 0 profit:", t);
}

      //  const profit = Number(t.profit || 0);
      // let profit = Number(t.profit || 0);
      // if (profit === 0 && t.close_price && t.open_price && t.volume) {
      //   const diff = Number(t.close_price) - Number(t.open_price);
      //   const dir = t.type === "buy" ? 1 : -1;
      //   profit = diff * dir * Number(t.volume) * 100;
      // }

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
          profit,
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

//     // 1. Account snapshot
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

//     // 3. Sync open trades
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

//     // 4. Close trades that are no longer open in MT5
//     if (openTickets.length > 0) {
//       await admin
//         .from("trades")
//         .update({ is_open: false, updated_at: new Date().toISOString() })
//         .eq("is_open", true)
//         .not("ticket", "in", `(${openTickets.join(",")})`);
//     }
//     // Note: if openTickets is empty, we do nothing — avoids wiping rows
//     // when EA briefly sends an empty array.

//     // 5. Sync closed trades
//     const closedTrades = Array.isArray(body.closed_trades) ? body.closed_trades : [];

//     for (const t of closedTrades) {
//       if (!t.ticket) continue;

//       let profit = Number(t.profit || 0);
//       if (profit === 0 && t.close_price && t.open_price && t.volume) {
//         const diff = Number(t.close_price) - Number(t.open_price);
//         const dir = t.type === "buy" ? 1 : -1;
//         profit = diff * dir * Number(t.volume) * 100;
//       }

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
//           profit,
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