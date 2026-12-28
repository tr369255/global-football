import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell, { Panel } from "@/components/AdminShell";
import OverviewClient from "@/components/admin/OverviewClient";
import { loadDashboardExtra } from "@/lib/admin-data";
import { ROLES } from "@/lib/roles";

export const instant = false;

export default async function AdminDashboard() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  const d = await loadDashboardExtra();
  const canSettle = session.staffRole === "super_admin" || session.staffRole === "admin";

  return (
    <AdminShell active="/admin" username={session.username} role={session.staffRole} title="Tổng quan" subtitle="ADMIN DASHBOARD • GLOBAL FOOTBALL • Cảnh báo real-time">
      <OverviewClient dbOk={d.dbOk} canSettle={canSettle} />

      <div className="mt-6 grid grid-cols-2 gap-5">
        <Panel title="Nhật ký hoạt động Admin" subtitle="12 thao tác gần nhất">
          {d.logs.length ? (
            <ul className="divide-y divide-white/5">{d.logs.map((l, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate"><b className="text-sky-300">{l.actor}</b> <span className="text-slate-300">{l.action}</span></span>
                <span className="shrink-0 text-xs text-slate-500">{new Date(l.created_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</span>
              </li>
            ))}</ul>
          ) : <p className="text-sm text-slate-400">Chưa có hoạt động nào.</p>}
        </Panel>
        <Panel title="Vai trò & quyền hạn" subtitle="Số tài khoản theo từng vai trò" right={<Link href="/admin/roles" className="text-sm font-bold text-emerald-400">Chi tiết →</Link>}>
          <div className="space-y-2">{ROLES.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-sm">
              <div className="flex items-center gap-3"><span className={`rounded-md border px-2 py-0.5 text-xs font-bold ${r.color}`}>{r.name}</span><span className="text-slate-300">{r.scope}</span></div>
              <b>{d.roleCounts[r.id] ?? 0}</b>
            </div>
          ))}
            <div className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400"><span>Thành viên thường</span><b>{d.roleCounts.member ?? 0}</b></div>
          </div>
        </Panel>
      </div>
    </AdminShell>
  );
}
