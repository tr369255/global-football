import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell, { Panel } from "@/components/AdminShell";
import FilterBar from "@/components/admin/FilterBar";
import { getDb } from "@/lib/db";
import { can } from "@/lib/roles";

export const instant = false;

const KINDS: Record<string, { label: string; cls: string }> = {
  admin_add: { label: "Admin cộng", cls: "bg-green-500/15 text-green-300" },
  admin_sub: { label: "Admin trừ", cls: "bg-red-500/15 text-red-300" },
  reset: { label: "Đặt lại về 0", cls: "bg-red-500/15 text-red-300" },
  bet: { label: "Đặt cược", cls: "bg-amber-500/15 text-amber-300" },
  payout: { label: "Trả thưởng", cls: "bg-emerald-500/15 text-emerald-300" },
  refund: { label: "Hoàn điểm", cls: "bg-cyan-500/15 text-cyan-300" },
};

type Row = { id: number; username: string; amount: string | number; balance: string | number | null; kind: string; note: string | null; actor: string | null; created_at: string };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<{ q?: string; kind?: string }> }) {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/transactions");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  if (!can(session.staffRole, "members")) redirect("/admin");
  const { q = "", kind = "" } = await searchParams;
  const like = `%${q.trim()}%`;
  const k = KINDS[kind] ? kind : "";
  const sql = await getDb().catch(() => null);
  const rows = (sql ? await sql`
    SELECT * FROM gf_points_tx
    WHERE username ILIKE ${like} AND (${k} = '' OR kind = ${k})
    ORDER BY created_at DESC LIMIT 500
  ` : []) as Row[];
  const plus = rows.reduce((s, r) => s + Math.max(0, Number(r.amount)), 0);
  const minus = rows.reduce((s, r) => s + Math.min(0, Number(r.amount)), 0);
  const fmt = (d: string) => new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <AdminShell active="/admin/transactions" username={session.username} role={session.staffRole} title="Lịch sử giao dịch" subtitle={`${rows.length} giao dịch điểm ảo • Cộng ${plus.toLocaleString("vi-VN")} • Trừ ${Math.abs(minus).toLocaleString("vi-VN")}`}>
      <Panel title="Giao dịch điểm ảo" subtitle="Cộng / trừ của Admin, đặt cược, trả thưởng, hoàn điểm">
        <FilterBar action="/admin/transactions" q={q} placeholder="Tìm theo tài khoản..." select={{ name: "kind", value: k, options: [{ value: "", label: "Tất cả loại" }, ...Object.entries(KINDS).map(([value, v]) => ({ value, label: v.label }))] }} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead><tr className="border-b border-white/10 text-left text-xs text-slate-400"><th className="py-2">Thời gian</th><th>Thành viên</th><th>Loại</th><th className="text-right">Số điểm</th><th className="text-right">Số dư sau</th><th className="pl-4">Nội dung</th><th>Người thực hiện</th></tr></thead>
            <tbody>{rows.map((r) => {
              const a = Number(r.amount);
              const kd = KINDS[r.kind] ?? { label: r.kind, cls: "bg-white/10 text-slate-300" };
              return (
                <tr key={r.id} className="border-b border-white/5">
                  <td className="py-2.5 text-slate-300">{fmt(r.created_at)}</td>
                  <td className="font-semibold">@{r.username}</td>
                  <td><span className={`rounded-md px-2 py-0.5 text-xs font-bold ${kd.cls}`}>{kd.label}</span></td>
                  <td className={`text-right font-bold ${a >= 0 ? "text-green-400" : "text-red-400"}`}>{a >= 0 ? "+" : "−"}{Math.abs(a).toLocaleString("vi-VN")}</td>
                  <td className="text-right text-amber-300">{r.balance == null ? "—" : Number(r.balance).toLocaleString("vi-VN")}</td>
                  <td className="pl-4 text-slate-300">{r.note ?? ""}</td>
                  <td className="text-slate-400">{r.actor ? `@${r.actor}` : "Thành viên"}</td>
                </tr>
              );
            })}</tbody>
          </table>
          {!rows.length && <p className="py-6 text-center text-sm text-slate-400">Chưa có giao dịch nào. Lịch sử được ghi từ lúc cập nhật này.</p>}
        </div>
      </Panel>
    </AdminShell>
  );
}
