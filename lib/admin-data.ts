import { getDb } from "@/lib/db";

export type DashboardExtra = {
  dbOk: boolean;
  logs: { actor: string; action: string; created_at: string }[];
  roleCounts: Record<string, number>;
};

/** Phần ít thay đổi của trang Tổng quan (nhật ký Admin, số tài khoản theo vai trò). */
export async function loadDashboardExtra(): Promise<DashboardExtra> {
  const empty: DashboardExtra = { dbOk: false, logs: [], roleCounts: {} };
  try {
    const sql = await getDb();
    if (!sql) return empty;
    const [logs, roles] = await Promise.all([
      sql`SELECT actor, action, created_at FROM gf_admin_logs ORDER BY created_at DESC LIMIT 12`,
      sql`SELECT COALESCE(staff_role, CASE WHEN username = 'GLOBAL' THEN 'super_admin' END, 'member') AS role, COUNT(*)::int AS n FROM gf_users GROUP BY 1`,
    ]);
    const roleCounts: Record<string, number> = {};
    for (const r of roles) roleCounts[r.role as string] = r.n as number;
    return { dbOk: true, logs: logs as DashboardExtra["logs"], roleCounts };
  } catch {
    return empty;
  }
}
