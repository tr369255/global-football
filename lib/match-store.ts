import type { NeonQueryFunction } from "@neondatabase/serverless";
import type { PMatch } from "@/lib/predict-data";
import { getState, loadMatches, setState } from "@/lib/predict-server";
import { logTx } from "@/lib/db";
import { settleLeg, settleTicket, type BetLeg, type FinalResult, type LegResult } from "@/lib/settle";

type Sql = NeonQueryFunction<false, false>;
type Ov = Partial<PMatch> & { locked?: string | null };

/** Gộp tỷ lệ ghi đè cũ (overrides) vào trận để dữ liệu trận là nguồn duy nhất. */
function bake(m: PMatch, o?: Ov): PMatch {
  if (!o) return m;
  const { locked, ...rest } = o;
  return { ...m, ...rest, locked: locked === undefined ? m.locked : locked ?? undefined };
}

/**
 * Sửa 1 trận trong danh sách dùng chung (gf_predict_state "matches") – Trang chủ đọc lại trong 2–3 giây.
 * fn nhận trận hiện tại (đã gộp overrides) và trả về trận mới.
 */
export async function updateMatch(sql: Sql, id: string, fn: (m: PMatch) => PMatch): Promise<PMatch | null> {
  const [list, ov] = await Promise.all([loadMatches(sql), getState<Record<string, Ov>>(sql, "overrides", {})]);
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) return null;
  const next = fn(bake(list[i], ov[id]));
  if (next.locked === undefined || next.locked === null || next.locked === "") delete (next as { locked?: string }).locked;
  const copy = list.slice();
  copy[i] = next;
  await setState(sql, "matches", copy);
  if (ov[id]) { delete ov[id]; await setState(sql, "overrides", ov); }
  return next;
}

export async function findMatch(sql: Sql, id: string): Promise<PMatch | null> {
  const [list, ov] = await Promise.all([loadMatches(sql), getState<Record<string, Ov>>(sql, "overrides", {})]);
  const m = list.find((x) => x.id === id);
  return m ? bake(m, ov[id]) : null;
}

type TicketRow = { code: string; username: string; data: Record<string, unknown>; stake: string | number; payout: string | number; status: string };

export function ticketLegs(data: Record<string, unknown>): BetLeg[] {
  if (Array.isArray(data.legs)) return data.legs as BetLeg[];
  return [{ matchId: String(data.matchId ?? ""), match: String(data.match ?? ""), market: String(data.market ?? ""), pick: String(data.pick ?? ""), odd: Number(data.odd ?? 1) }];
}

/**
 * Chốt kết quả 1 trận: đối chiếu mọi vé Cược Đơn có trận này và từng chân (leg) của vé Xiên thẳng / Xiên hệ thống.
 * Vé đủ kết quả → cộng điểm thưởng (hoặc hoàn điểm khi mọi chân hoàn); vé có chân thua → Thua; còn chân chờ trận khác → giữ.
 */
export async function settleMatch(sql: Sql, id: string, final: FinalResult, actor: string) {
  const m = await updateMatch(sql, id, (cur) => ({ ...cur, status: "finished", score: final.score, corners: final.corners, yellow: final.yellow, ht: final.ht ?? cur.ht, locked: undefined, settledAt: new Date().toISOString() }));
  if (!m) throw new Error("Không tìm thấy trận.");
  const rows = (await sql`
    SELECT code, username, data, stake, payout, status FROM gf_predict_tickets
    WHERE status = 'running' AND (data->>'matchId' = ${id} OR data->'legs' @> ${JSON.stringify([{ matchId: id }])}::jsonb)
  `) as TicketRow[];
  const out = { checked: rows.length, won: 0, lost: 0, refunded: 0, pending: 0, paidPoints: 0 };
  for (const t of rows) {
    const legs = ticketLegs(t.data);
    const results = { ...((t.data.results as Record<string, LegResult>) ?? {}) };
    for (const l of legs) if (l.matchId === id) results[id] = settleLeg(l, final);
    const data = { ...t.data, results };
    const stake = Number(t.stake);
    const done = settleTicket(legs, results, stake);
    if (!done) {
      await sql`UPDATE gf_predict_tickets SET data = ${JSON.stringify(data)}::jsonb WHERE code = ${t.code} AND status = 'running'`;
      out.pending++;
      continue;
    }
    const status = done.status === "refund" ? "void" : done.status;
    const upd = await sql`UPDATE gf_predict_tickets SET status = ${status}, payout = ${done.status === "lost" ? Number(t.payout) : done.payout}, data = ${JSON.stringify({ ...data, settledAt: new Date().toISOString() })}::jsonb WHERE code = ${t.code} AND status = 'running' RETURNING code`;
    if (!upd.length) continue;
    if (done.status === "lost") { out.lost++; continue; }
    const bal = await sql`UPDATE gf_predict_points SET points = points + ${done.payout} WHERE username = ${t.username} RETURNING points`;
    await logTx(sql, { username: t.username, amount: done.payout, balance: bal.length ? Number(bal[0].points) : null, kind: done.status === "refund" ? "refund" : "payout", note: `${done.status === "refund" ? "Hoàn điểm" : "Thắng"} phiếu ${t.code} (chốt ${m.home} ${final.score[0]}-${final.score[1]} ${m.away})`, actor });
    if (done.status === "refund") out.refunded++; else { out.won++; out.paidPoints += done.payout; }
  }
  return out;
}
