import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell, { Panel } from "@/components/AdminShell";
import { ROLES, PERMISSION_LABELS } from "@/lib/roles";

export const instant = false;

export default async function RolesPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  const perms = Object.keys(PERMISSION_LABELS);
  return (
    <AdminShell active="/admin/roles" username={session.username} role={session.staffRole} title="Vai trò & quyền hạn" subtitle="Ma trận phân quyền của khu vực quản trị">
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ROLES.map((r) => (
          <div key={r.id} className="rounded-2xl border border-white/10 bg-[#111a2e] p-5">
            <span className={`rounded-md border px-2 py-1 text-xs font-bold ${r.color}`}>{r.name}</span>
            <p className="mt-3 font-semibold">{r.scope}</p>
            <p className="mt-1 text-xs text-slate-400">{r.permissions.map((p) => PERMISSION_LABELS[p]).join(" • ")}</p>
          </div>
        ))}
      </div>
      <Panel title="Ma trận quyền">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="border-b border-white/10 text-xs text-slate-400"><th className="py-2 text-left">Quyền</th>{ROLES.map((r) => <th key={r.id}>{r.name}</th>)}</tr></thead>
            <tbody>{perms.map((p) => (
              <tr key={p} className="border-b border-white/5 text-center">
                <td className="py-2 text-left">{PERMISSION_LABELS[p]}</td>
                {ROLES.map((r) => <td key={r.id}>{r.permissions.includes(p) ? <span className="text-green-400">✓</span> : <span className="text-slate-600">—</span>}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-slate-400">Tài khoản GLOBAL luôn là Super Admin. Super Admin gán vai trò cho thành viên ở mục Thành viên.</p>
      </Panel>
    </AdminShell>
  );
}
