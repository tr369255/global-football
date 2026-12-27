import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logTx } from "@/lib/db";
import { DEFAULT_CFG, getPoints, getState } from "@/lib/predict-server";

type Sel = { matchId: string; match: string; market: string; pick: string; odd: number; key: string };

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Đăng nhập để dự đoán." }, { status: 401 });
  const sql = await getDb();
  if (!sql) return NextResponse.json({ error: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  const body = (await request.json().catch(() => ({}))) as { selection?: Sel; stake?: number };
  const sel = body.selection;
  const stake = Math.floor(Number(body.stake));
  if (!sel || typeof sel.matchId !== "string" || !(Number(sel.odd) > 1) || !(stake > 0)) return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  const config = { ...DEFAULT_CFG, ...(await getState(sql, "config", DEFAULT_CFG)) };
  if (!config.open) return NextResponse.json({ error: "Hệ thống đang tạm dừng nhận dự đoán." }, { status: 400 });
  if (stake > config.maxStake) return NextResponse.json({ error: `Tối đa ${config.maxStake.toLocaleString("en-US")} điểm mỗi phiếu.` }, { status: 400 });
  const ov = await getState<Record<string, { locked?: string | null }>>(sql, "overrides", {});
  if (ov[sel.matchId]?.locked) return NextResponse.json({ error: "Trận này đang khóa kèo." }, { status: 400 });
  await getPoints(sql, session.username);
  const upd = await sql`UPDATE gf_predict_points SET points = points - ${stake} WHERE username = ${session.username} AND points >= ${stake} RETURNING points`;
  if (!upd.length) return NextResponse.json({ error: "Không đủ điểm." }, { status: 400 });
  const code = `#${Math.floor(1000 + Math.random() * 9000)}${Date.now().toString().slice(-2)}`;
  const payout = Math.round(stake * Number(sel.odd));
  await sql`INSERT INTO gf_predict_tickets (code, username, data, stake, payout) VALUES (${code}, ${session.username}, ${JSON.stringify(sel)}::jsonb, ${stake}, ${payout})`;
  await logTx(sql, { username: session.username, amount: -stake, balance: Number(upd[0].points), kind: "bet", note: `Đặt phiếu ${code} • ${sel.match} • ${sel.pick}` });
  return NextResponse.json({ ok: true, code, points: Number(upd[0].points) });
}
