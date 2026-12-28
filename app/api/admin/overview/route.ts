import { NextResponse, connection } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { loadLeagues, loadMatches } from "@/lib/predict-server";
import { players } from "@/lib/football";

export type Overview = {
  ok: boolean;
  members: number; membersToday: number; online: number; onlineMembers: number;
  matches: number; finished: number; live: number; upcoming: number;
  predictions: number; predictionsToday: number; running: number;
  leagues: number; teams: number; players: number;
  chart: { day: string; visits: number; bets: number }[];
  now: number;
};

// Số liệu trang Tổng quan Admin (đọc lại 3 giây/lần).
export async function GET() {
  await connection();
  const session = await getCurrentSession();
  if (!session?.staffRole) return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  const sql = await getDb();
  if (!sql) return NextResponse.json({ ok: false });
  const [ms, lg, u, o, t, chart] = await Promise.all([
    loadMatches(sql),
    loadLeagues(sql),
    sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int AS today FROM gf_users`,
    sql`SELECT COUNT(*)::int AS total, COUNT(username)::int AS members FROM gf_presence WHERE last_seen > NOW() - INTERVAL '5 minutes'`,
    sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'running')::int AS running, COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int AS today FROM gf_predict_tickets`,
    sql`
      WITH days AS (
        SELECT generate_series((NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 364, (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, INTERVAL '1 day')::date AS day
      ), b AS (
        SELECT (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day, COUNT(*)::int AS n FROM gf_predict_tickets GROUP BY 1
      )
      SELECT to_char(d.day, 'YYYY-MM-DD') AS day, COALESCE(v.visits, 0)::int AS visits, COALESCE(b.n, 0)::int AS bets
      FROM days d LEFT JOIN gf_visits v ON v.day = d.day LEFT JOIN b ON b.day = d.day
      ORDER BY d.day
    `,
  ]);
  const teams = new Set(ms.flatMap((m) => [m.home, m.away]));
  const body: Overview = {
    ok: true,
    members: u[0].total, membersToday: u[0].today, online: o[0].total, onlineMembers: o[0].members,
    matches: ms.length, finished: ms.filter((m) => m.status === "finished").length, live: ms.filter((m) => m.status === "live").length, upcoming: ms.filter((m) => m.status === "upcoming").length,
    predictions: t[0].total, predictionsToday: t[0].today, running: t[0].running,
    leagues: lg.filter((l) => !l.hidden).length, teams: teams.size, players: players.length,
    chart: chart as Overview["chart"],
    now: Date.now(),
  };
  const res = NextResponse.json(body);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
