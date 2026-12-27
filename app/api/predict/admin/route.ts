import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logAdmin, logTx } from "@/lib/db";
import { DEFAULT_CFG, getState, setState } from "@/lib/predict-server";

type Body = { action?: string; id?: string; data?: Record<string, unknown>; code?: string; status?: string; config?: { maxStake?: number; open?: boolean } };

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session?.staffRole) return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  const sql = await getDb();
  if (!sql) return NextResponse.json({ error: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  const b = (await request.json().catch(() => ({}))) as Body;

  if ((b.action === "odds" || b.action === "lock") && b.id) {
    const ov = await getState<Record<string, Record<string, unknown>>>(sql, "overrides", {});
    const cur = ov[b.id] ?? {};
    ov[b.id] = b.action === "lock" ? { ...cur, locked: cur.locked ? null : "Khóa khẩn cấp" } : { ...cur, ...b.data };
    await setState(sql, "overrides", ov);
    await logAdmin(sql, session.username, b.action === "lock" ? `${ov[b.id].locked ? "Khóa" : "Mở"} kèo trận ${b.id}` : `Sửa tỷ lệ trận ${b.id}`);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "ticket" && b.code && (b.status === "paid" || b.status === "cancelled")) {
    const r = await sql`UPDATE gf_predict_tickets SET status = ${b.status} WHERE code = ${b.code} AND status = 'running' RETURNING username, stake, payout`;
    if (!r.length) return NextResponse.json({ error: "Phiếu không còn ở trạng thái đang chạy." }, { status: 400 });
    const add = b.status === "paid" ? Number(r[0].payout) : Number(r[0].stake);
    const bal = await sql`UPDATE gf_predict_points SET points = points + ${add} WHERE username = ${r[0].username as string} RETURNING points`;
    await logTx(sql, { username: r[0].username as string, amount: add, balance: bal.length ? Number(bal[0].points) : null, kind: b.status === "paid" ? "payout" : "refund", note: `${b.status === "paid" ? "Trả thưởng" : "Hoàn điểm hủy"} phiếu ${b.code}`, actor: session.username });
    await logAdmin(sql, session.username, `${b.status === "paid" ? "Trả thưởng" : "Hủy"} phiếu ${b.code}`);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "config" && b.config) {
    const c = { maxStake: Math.max(1, Math.floor(Number(b.config.maxStake) || DEFAULT_CFG.maxStake)), open: !!b.config.open };
    await setState(sql, "config", c);
    await logAdmin(sql, session.username, `Cập nhật cấu hình dự đoán (tối đa ${c.maxStake}, ${c.open ? "bật" : "tắt"})`);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
}
