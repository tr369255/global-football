import { NextResponse, connection } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { can } from "@/lib/roles";

// Danh sách vé cược cho bảng "Duyệt vé cược" (đọc lại 2,5 giây/lần).
export async function GET(request: Request) {
  await connection();
  const session = await getCurrentSession();
  if (!session?.staffRole || !can(session.staffRole, "members")) return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  const sql = await getDb();
  if (!sql) return NextResponse.json({ tickets: [], stats: null });
  const sp = new URL(request.url).searchParams;
  const q = `%${(sp.get("q") ?? "").trim().slice(0, 60)}%`;
  const status = sp.get("status") ?? "";
  const kind = sp.get("kind") ?? "";
  const rows = await sql`
    SELECT code, username, data, stake, payout, status, created_at FROM gf_predict_tickets
    WHERE (username ILIKE ${q} OR code ILIKE ${q} OR data->>'match' ILIKE ${q})
      AND (${status} = '' OR status = ${status})
      AND (${kind} = '' OR COALESCE(data->>'kind', 'single') = ${kind})
    ORDER BY created_at DESC LIMIT 300
  `;
  const st = await sql`
    SELECT COUNT(*) FILTER (WHERE status = 'running')::int AS running,
      COALESCE(SUM(stake) FILTER (WHERE status = 'running'), 0)::bigint AS running_stake,
      COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int AS today,
      COALESCE(SUM(payout) FILTER (WHERE status = 'paid'), 0)::bigint AS paid
    FROM gf_predict_tickets
  `;
  const res = NextResponse.json({
    tickets: rows.map((r) => ({ code: r.code, user: r.username, data: r.data, stake: Number(r.stake), payout: Number(r.payout), status: r.status, at: new Date(r.created_at as string).toISOString() })),
    stats: { running: st[0].running, runningStake: Number(st[0].running_stake), today: st[0].today, paid: Number(st[0].paid) },
    canPay: session.staffRole === "super_admin" || session.staffRole === "admin",
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
