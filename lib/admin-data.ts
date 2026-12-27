import { getDb } from "@/lib/db";
import type { DayPoint } from "@/components/ActivityChart";

export type DashboardData = {
  dbOk: boolean;
  members: number; membersToday: number; online: number; onlineMembers: number;
  visits: number; visitsToday: number;
  chart: DayPoint[];
  logs: { actor: string; action: string; created_at: string }[];
  roleCounts: Record<string, number>;
};

export async function loadDashboard(): Promise<DashboardData> {
  const empty: DashboardData = { dbOk: false, members: 0, membersToday: 0, online: 0, onlineMembers: 0, visits: 0, visitsToday: 0, chart: [], logs: [], roleCounts: {} };
  try {
    const sql = await getDb();
    if (!sql) return empty;
    const [m, o, v, chart, logs, roles] = await Promise.all([
      sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int AS today FROM gf_users`,
      sql`SELECT COUNT(*)::int AS total, COUNT(username)::int AS members FROM gf_presence WHERE last_seen > NOW() - INTERVAL '5 minutes'`,
      sql`SELECT COALESCE(SUM(visits),0)::int AS total, COALESCE(SUM(visits) FILTER (WHERE day = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date),0)::int AS today FROM gf_visits`,
      sql`
        WITH days AS (
          SELECT generate_series((NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 364, (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, INTERVAL '1 day')::date AS day
        )
        SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
               COALESCE(v.visits, 0)::int AS visits,
               (SELECT COUNT(*)::int FROM gf_users u WHERE (u.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d.day) AS signups
        FROM days d LEFT JOIN gf_visits v ON v.day = d.day
        ORDER BY d.day
      `,
      sql`SELECT actor, action, created_at FROM gf_admin_logs ORDER BY created_at DESC LIMIT 12`,
      sql`SELECT COALESCE(staff_role, CASE WHEN username = 'GLOBAL' THEN 'super_admin' END, 'member') AS role, COUNT(*)::int AS n FROM gf_users GROUP BY 1`,
    ]);
    const roleCounts: Record<string, number> = {};
    for (const r of roles) roleCounts[r.role as string] = r.n as number;
    return {
      dbOk: true,
      members: m[0].total, membersToday: m[0].today, online: o[0].total, onlineMembers: o[0].members,
      visits: v[0].total, visitsToday: v[0].today,
      chart: chart as DayPoint[],
      logs: logs as DashboardData["logs"],
      roleCounts,
    };
  } catch {
    return empty;
  }
}
