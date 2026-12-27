import type { NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;
export const START_POINTS = 0; // Tài khoản mới bắt đầu 0 điểm; Admin cộng điểm thủ công.
export const DEFAULT_CFG = { maxStake: 20_000_000, open: true };

export async function getState<T>(sql: Sql, key: string, d: T): Promise<T> {
  const r = await sql`SELECT data FROM gf_predict_state WHERE key = ${key}`;
  return r.length ? (r[0].data as T) : d;
}
export async function setState(sql: Sql, key: string, data: unknown) {
  await sql`INSERT INTO gf_predict_state (key, data) VALUES (${key}, ${JSON.stringify(data)}::jsonb)
            ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`;
}
export async function getPoints(sql: Sql, username: string): Promise<number> {
  await sql`INSERT INTO gf_predict_points (username, points) VALUES (${username}, ${START_POINTS}) ON CONFLICT (username) DO NOTHING`;
  const r = await sql`SELECT points FROM gf_predict_points WHERE username = ${username}`;
  return Number(r[0].points);
}
export function rowToTicket(r: Record<string, unknown>) {
  return {
    code: r.code as string,
    user: r.username as string,
    selection: r.data,
    stake: Number(r.stake),
    payout: Number(r.payout),
    status: r.status as string,
    at: new Date(r.created_at as string).toISOString(),
  };
}

// ===== Dữ liệu trận & giải dùng chung (Trang chủ + /admin) =====
import { initialMatches, LEAGUES, mergeLeagues, type LeagueInfo, type PMatch } from "@/lib/predict-data";

export async function loadMatches(sql: Sql): Promise<PMatch[]> {
  return (await getState<PMatch[] | null>(sql, "matches", null)) ?? initialMatches;
}
/** Danh sách giải đầy đủ: bản Admin đã chỉnh (league_list), nếu chưa có thì giải mặc định + giải tự thêm cũ. */
export async function loadLeagues(sql: Sql): Promise<LeagueInfo[]> {
  const list = await getState<LeagueInfo[] | null>(sql, "league_list", null);
  if (list) return list;
  const extra = await getState<LeagueInfo[]>(sql, "leagues", []);
  return mergeLeagues(extra, [], LEAGUES);
}
