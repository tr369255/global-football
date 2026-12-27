import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell, { Panel } from "@/components/AdminShell";
import FilterBar from "@/components/admin/FilterBar";
import { getDb } from "@/lib/db";
import { can } from "@/lib/roles";

export const instant = false;

const STATUS: Record<string, { label: string; cls: string }> = {
  running: { label: "Đang chạy", cls: "bg-amber-500/15 text-amber-300" },
  paid: { label: "Đã trả thưởng", cls: "bg-green-500/15 text-green-300" },
  cancelled: { label: "Đã hủy", cls: "bg-slate-500/20 text-slate-300" },
  lost: { label: "Thua", cls: "bg-red-500/15 text-red-300" },
};

type Row = { code: string; username: string; data: { match?: string; market?: string; pick?: string; odd?: number } | null; stake: string | number; payout: string | number; status: string; created_at: string };

export default async function BetsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/bets");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  if (!can(session.staffRole, "members")) redirect("/admin");
  const { q = "", status = "" } = await searchParams;
  const like = `%${q.trim()}%`;
  const st = STATUS[status] ? status : "";
  const sql = await getDb().catch(() => null);
  const rows = (sql ? await sql`
    SELECT * FROM gf_predict_tickets
    WHERE (username ILIKE ${like} OR code ILIKE ${like} OR data->>'match' ILIKE ${like}) AND (${st} = '' OR status = ${st})
    ORDER BY created_at DESC LIMIT 500
  ` : []) as Row[];
  const stake = rows.reduce((s, r) => s + Number(r.stake), 0);
  const paid = rows.filter((r) => r.status === "paid").reduce((s, r) => s + Number(r.payout), 0);
  const running = rows.filter((r) => r.status === "running").length;
  const fmt = (d: string) => new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <AdminShell active="/admin/bets" username={session.username} role={session.staffRole} title="Lịch sử đặt cược" subtitle={`${rows.length} phiếu dự đoán bằng điểm ảo`}>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#111a2e] p-5"><p className="text-sm text-slate-400">Tổng điểm đặt</p><p className="mt-2 text-2xl font-black text-amber-300">{stake.toLocaleString("vi-VN")}</p></div>
        <div className="rounded-2xl border border-white/10 bg-[#111a2e] p-5"><p className="text-sm text-slate-400">Đã trả thưởng</p><p className="mt-2 text-2xl font-black text-green-400">{paid.toLocaleString("vi-VN")}</p></div>
        <div className="rounded-2xl border border-white/10 bg-[#111a2e] p-5"><p className="text-sm text-slate-400">Phiếu đang chạy</p><p className="mt-2 text-2xl font-black">{running}</p></div>
      </div>
      <Panel title="Danh sách phiếu" subtitle="Duyệt trả thưởng / hủy phiếu ở mục Kèo & Dự đoán">
        <FilterBar action="/admin/bets" q={q} placeholder="Tìm tài khoản, mã phiếu hoặc trận..." select={{ name: "status", value: st, options: [{ value: "", label: "Tất cả trạng thái" }, ...Object.entries(STATUS).map(([value, v]) => ({ value, label: v.label }))] }} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead><tr className="border-b border-white/10 text-left text-xs text-slate-400"><th className="py-2">Thời gian</th><th>Mã phiếu</th><th>Thành viên</th><th>Trận / Lựa chọn</th><th className="text-right">Tỷ lệ</th><th className="text-right">Điểm đặt</th><th className="text-right">Thưởng dự kiến</th><th className="pl-4">Trạng thái</th></tr></thead>
            <tbody>{rows.map((r) => {
              const s = STATUS[r.status] ?? { label: r.status, cls: "bg-white/10 text-slate-300" };
              return (
                <tr key={r.code} className="border-b border-white/5">
                  <td className="py-2.5 text-slate-300">{fmt(r.created_at)}</td>
                  <td className="font-mono text-xs">{r.code}</td>
                  <td className="font-semibold">@{r.username}</td>
                  <td><div>{r.data?.match ?? "—"}</div><div className="text-xs text-slate-400">{[r.data?.market, r.data?.pick].filter(Boolean).join(" • ")}</div></td>
                  <td className="text-right">{r.data?.odd ?? "—"}</td>
                  <td className="text-right font-bold text-amber-300">{Number(r.stake).toLocaleString("vi-VN")}</td>
                  <td className="text-right text-green-400">{Number(r.payout).toLocaleString("vi-VN")}</td>
                  <td className="pl-4"><span className={`rounded-md px-2 py-0.5 text-xs font-bold ${s.cls}`}>{s.label}</span></td>
                </tr>
              );
            })}</tbody>
          </table>
          {!rows.length && <p className="py-6 text-center text-sm text-slate-400">Chưa có phiếu nào.</p>}
        </div>
      </Panel>
    </AdminShell>
  );
}
