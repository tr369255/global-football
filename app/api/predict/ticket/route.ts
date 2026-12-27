import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logTx } from "@/lib/db";
import { DEFAULT_CFG, getPoints, getState } from "@/lib/predict-server";

// Đặt phiếu dự đoán bằng điểm ảo (miễn phí – không nạp, không rút, không quy đổi ra tiền).
type Leg = { matchId: string; match: string; market: string; pick: string; odd: number };
type Bet = { legs: Leg[]; stake: number };
const KIND_LABEL: Record<string, string> = { single: "Đơn", acca: "Xiên thẳng", system: "Xiên hệ thống" };

function cleanLeg(l: unknown): Leg | null {
  const x = l as Partial<Leg>;
  if (!x || typeof x.matchId !== "string" || typeof x.match !== "string" || typeof x.market !== "string" || typeof x.pick !== "string") return null;
  const odd = Math.round(Number(x.odd) * 100) / 100;
  if (!(odd > 1) || odd > 1000) return null;
  return { matchId: x.matchId.slice(0, 40), match: x.match.slice(0, 120), market: x.market.slice(0, 60), pick: x.pick.slice(0, 80), odd };
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Đăng nhập để dự đoán." }, { status: 401 });
  const sql = await getDb();
  if (!sql) return NextResponse.json({ error: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  const body = (await request.json().catch(() => ({}))) as { kind?: string; label?: string; bets?: unknown[]; selection?: unknown; stake?: number };

  // Tương thích kiểu cũ: 1 kèo + stake
  const rawBets = Array.isArray(body.bets) ? body.bets : body.selection ? [{ legs: [body.selection], stake: body.stake }] : [];
  const kind = KIND_LABEL[body.kind ?? ""] ? (body.kind as string) : "single";
  if (!rawBets.length || rawBets.length > 60) return NextResponse.json({ error: "Phiếu không hợp lệ." }, { status: 400 });

  const bets: Bet[] = [];
  for (const rb of rawBets) {
    const b = rb as { legs?: unknown[]; stake?: unknown };
    const legs = (Array.isArray(b.legs) ? b.legs : []).map(cleanLeg);
    const stake = Math.floor(Number(b.stake));
    if (!legs.length || legs.length > 10 || legs.some((l) => !l) || !(stake > 0)) return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
    const ls = legs as Leg[];
    if (new Set(ls.map((l) => l.matchId)).size !== ls.length) return NextResponse.json({ error: "Mỗi trận chỉ chọn 1 kèo trong một vé xiên." }, { status: 400 });
    bets.push({ legs: ls, stake });
  }

  const config = { ...DEFAULT_CFG, ...(await getState(sql, "config", DEFAULT_CFG)) };
  if (!config.open) return NextResponse.json({ error: "Hệ thống đang tạm dừng nhận dự đoán." }, { status: 400 });
  const total = bets.reduce((s, b) => s + b.stake, 0);
  if (bets.some((b) => b.stake > config.maxStake)) return NextResponse.json({ error: `Tối đa ${config.maxStake.toLocaleString("vi-VN")} điểm mỗi vé.` }, { status: 400 });
  const ov = await getState<Record<string, { locked?: string | null }>>(sql, "overrides", {});
  if (bets.some((b) => b.legs.some((l) => ov[l.matchId]?.locked))) return NextResponse.json({ error: "Có trận đang khóa kèo." }, { status: 400 });

  await getPoints(sql, session.username);
  const upd = await sql`UPDATE gf_predict_points SET points = points - ${total} WHERE username = ${session.username} AND points >= ${total} RETURNING points`;
  if (!upd.length) return NextResponse.json({ error: "Không đủ điểm." }, { status: 400 });
  const balance = Number(upd[0].points);

  const group = `${Math.floor(1000 + Math.random() * 9000)}${Date.now().toString().slice(-2)}`;
  const codes: string[] = [];
  for (let i = 0; i < bets.length; i++) {
    const b = bets[i];
    const code = bets.length > 1 ? `#${group}-${i + 1}` : `#${group}`;
    const odd = Math.round(b.legs.reduce((p, l) => p * l.odd, 1) * 100) / 100;
    const payout = Math.round(b.stake * odd);
    const one = b.legs.length === 1;
    const data = one
      ? { ...b.legs[0], kind, label: body.label ?? KIND_LABEL[kind] }
      : { matchId: b.legs.map((l) => l.matchId).join(","), match: b.legs.map((l) => l.match).join(" | "), market: `${body.label ?? KIND_LABEL[kind]} • Xiên ${b.legs.length}`, pick: b.legs.map((l) => l.pick).join(" + "), odd, legs: b.legs, kind, label: body.label ?? KIND_LABEL[kind] };
    await sql`INSERT INTO gf_predict_tickets (code, username, data, stake, payout) VALUES (${code}, ${session.username}, ${JSON.stringify(data)}::jsonb, ${b.stake}, ${payout})`;
    codes.push(code);
  }
  await logTx(sql, { username: session.username, amount: -total, balance, kind: "bet", note: `Đặt ${body.label ?? KIND_LABEL[kind]} ${bets.length} vé (${codes[0]}${codes.length > 1 ? "…" : ""})` });
  return NextResponse.json({ ok: true, codes, points: balance });
}
