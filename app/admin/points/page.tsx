import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell, { Panel } from "@/components/AdminShell";
import FilterBar from "@/components/admin/FilterBar";
import PointsAdjust from "../members/PointsAdjust";
import ResetPoints from "../members/ResetPoints";
import { START_POINTS } from "@/lib/predict-server";
import { getDb } from "@/lib/db";
import { can } from "@/lib/roles";

export const instant = false;

type Row = { username: string; full_name: string; points: string | number | null };

export default async function PointsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/points");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  if (!can(session.staffRole, "members")) redirect("/admin");
  const { q = "" } = await searchParams;
  const like = `%${q.trim()}%`;
  const sql = await getDb().catch(() => null);
  const rows = (sql ? await sql`
    SELECT u.username, u.full_name, pp.points FROM gf_users u
    LEFT JOIN gf_predict_points pp ON pp.username = u.username
    WHERE u.username ILIKE ${like} OR u.full_name ILIKE ${like} OR u.phone ILIKE ${like}
    ORDER BY u.created_at DESC LIMIT 300
  ` : []) as Row[];
  const total = rows.reduce((s, r) => s + Number(r.points ?? 0), 0);
  const isSuper = session.staffRole === "super_admin";
  const canPoints = isSuper || session.staffRole === "admin";

  return (
    <AdminShell active="/admin/points" username={session.username} role={session.staffRole} title="Cộng / Trừ điểm" subtitle={`Điểm ảo miễn phí – không nạp, không rút, không quy đổi • Tổng đang lưu hành: ${total.toLocaleString("vi-VN")}`} actions={isSuper ? <ResetPoints /> : undefined}>
      <Panel title="Chọn thành viên" subtitle={canPoints ? "Nhập số điểm rồi bấm + Cộng hoặc − Trừ. Mọi thao tác được ghi vào Lịch sử giao dịch." : "Chỉ Super Admin hoặc Admin được cộng / trừ điểm."}>
        <FilterBar action="/admin/points" q={q} placeholder="Tìm tên, tài khoản hoặc số điện thoại..." />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="border-b border-white/10 text-left text-xs text-slate-400"><th className="py-2">Thành viên</th><th>Điểm ảo / Cộng – Trừ</th><th>Lịch sử</th></tr></thead>
            <tbody>{rows.map((u) => (
              <tr key={u.username} className="border-b border-white/5">
                <td className="py-2.5"><div className="font-semibold">{u.full_name}</div><div className="text-xs text-slate-400">@{u.username}</div></td>
                <td className="py-2"><PointsAdjust username={u.username} value={u.points == null ? START_POINTS : Number(u.points)} canEdit={canPoints} /></td>
                <td className="space-x-3 text-xs"><Link className="text-blue-400 hover:underline" href={`/admin/transactions?q=${encodeURIComponent(u.username)}`}>Giao dịch</Link><Link className="text-blue-400 hover:underline" href={`/admin/bets?q=${encodeURIComponent(u.username)}`}>Đặt cược</Link></td>
              </tr>
            ))}</tbody>
          </table>
          {!rows.length && <p className="py-6 text-center text-sm text-slate-400">Không tìm thấy thành viên.</p>}
        </div>
      </Panel>
    </AdminShell>
  );
}
