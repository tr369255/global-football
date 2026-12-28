import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell, { Panel } from "@/components/AdminShell";
import RoleSelect from "./RoleSelect";
import PointsAdjust from "./PointsAdjust";
import ResetPoints from "./ResetPoints";
import PasswordReset from "./PasswordReset";
import { START_POINTS } from "@/lib/predict-server";
import { getDb } from "@/lib/db";
import { can } from "@/lib/roles";

export const instant = false;

type Row = { id: number; full_name: string; username: string; phone: string; staff_role: string | null; created_at: string; last_login: string | null; online: boolean; points: string | number | null };

export default async function MembersPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  if (!can(session.staffRole, "members")) redirect("/admin");

  const sql = await getDb().catch(() => null);
  const rows = (sql ? await sql`
    SELECT u.id, u.full_name, u.username, u.phone, u.staff_role, u.created_at, u.last_login,
      EXISTS (SELECT 1 FROM gf_presence p WHERE p.username = u.username AND p.last_seen > NOW() - INTERVAL '5 minutes') AS online,
      (SELECT pp.points FROM gf_predict_points pp WHERE pp.username = u.username) AS points
    FROM gf_users u ORDER BY u.created_at DESC LIMIT 500
  ` : []) as Row[];
  const isSuper = session.staffRole === "super_admin";
  const canPoints = isSuper || session.staffRole === "admin";
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

  return (
    <AdminShell active="/admin/members" username={session.username} role={session.staffRole} title="Thành viên" subtitle={`${rows.length} tài khoản${isSuper ? " • Bạn có thể đổi vai trò" : " • Chỉ Super Admin được đổi vai trò"}`} actions={isSuper ? <ResetPoints /> : undefined}>
      <Panel title="Danh sách thành viên">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead><tr className="border-b border-white/10 text-left text-xs text-slate-400"><th className="py-2">Thành viên</th><th>Số điện thoại</th><th>Tham gia</th><th>Đăng nhập gần nhất</th><th>Điểm ảo</th><th>Vai trò</th><th>Mật khẩu</th></tr></thead>
            <tbody>{rows.map((u) => (
              <tr key={u.id} className="border-b border-white/5">
                <td className="py-2.5"><div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${u.online ? "bg-green-400" : "bg-slate-600"}`} /><div><div className="font-semibold">{u.full_name}</div><div className="text-xs text-slate-400">@{u.username}</div></div></div></td>
                <td className="text-slate-300">{u.phone.replace(/\d(?=\d{3})/g, "•")}</td>
                <td className="text-slate-300">{fmt(u.created_at)}</td>
                <td className="text-slate-300">{fmt(u.last_login)}</td>
                <td className="py-2"><PointsAdjust username={u.username} value={u.points == null ? START_POINTS : Number(u.points)} canEdit={canPoints} /></td>
                <td>{u.username === "GLOBAL" ? <span className="rounded-md border border-red-500/30 bg-red-500/15 px-2 py-1 text-xs font-bold text-red-300">Super Admin</span> : <RoleSelect id={u.id} value={u.staff_role ?? ""} disabled={!isSuper} />}</td>
                <td className="py-2"><PasswordReset id={u.id} username={u.username} disabled={!isSuper} /></td>
              </tr>
            ))}</tbody>
          </table>
          {!rows.length && <p className="py-6 text-center text-sm text-slate-400">Chưa có thành viên nào.</p>}
        </div>
      </Panel>
    </AdminShell>
  );
}
