import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell, { Panel } from "@/components/AdminShell";
import ActivityChart from "@/components/ActivityChart";
import { loadDashboard } from "@/lib/admin-data";
import { ROLES } from "@/lib/roles";
import { leagues, matches, players, teams, liveMatches, teamBySlug, fixtures } from "@/lib/football";

export const instant = false;

function Stat({ label, value, sub, icon, tone = "text-green-400" }: { label: string; value: string | number; sub: string; icon: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111a2e] p-5">
      <div className="flex items-center justify-between text-sm text-slate-400"><span>{label}</span><span>{icon}</span></div>
      <div className="mt-3 text-3xl font-black">{typeof value === "number" ? value.toLocaleString("vi-VN") : value}</div>
      <div className={`mt-1 text-xs ${tone}`}>{sub}</div>
    </div>
  );
}

const LEVEL = {
  "Nghiêm trọng": "border-red-500 bg-red-500/10 text-red-300",
  "Cảnh báo": "border-amber-500 bg-amber-500/10 text-amber-300",
  "Thông tin": "border-blue-500 bg-blue-500/10 text-blue-300",
};

export default async function AdminDashboard() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin");
  if (!session.staffRole) redirect("/admin/login?denied=1");

  const d = await loadDashboard();
  const live = liveMatches();
  const nextMatch = fixtures()[0];

  const alerts: { level: keyof typeof LEVEL; title: string; text: string }[] = [];
  if (!d.dbOk) alerts.push({ level: "Nghiêm trọng", title: "Cơ sở dữ liệu", text: "Không kết nối được cơ sở dữ liệu. Kiểm tra biến DATABASE_URL trên Vercel." });
  if ((process.env.SESSION_SECRET ?? "").length < 32) alerts.push({ level: "Nghiêm trọng", title: "Bảo mật phiên", text: "SESSION_SECRET chưa đủ 32 ký tự." });
  if (live.length) alerts.push({ level: "Cảnh báo", title: `${live.length} trận đang diễn ra`, text: live.map((m) => `${teamBySlug(m.home)!.short} ${m.homeScore}-${m.awayScore} ${teamBySlug(m.away)!.short}`).join(" • ") });
  if (d.membersToday) alerts.push({ level: "Thông tin", title: "Thành viên mới", text: `${d.membersToday} tài khoản đăng ký hôm nay.` });
  if (nextMatch) alerts.push({ level: "Thông tin", title: "Trận kế tiếp", text: `${teamBySlug(nextMatch.home)!.name} vs ${teamBySlug(nextMatch.away)!.name} lúc ${nextMatch.kickoff} ngày ${nextMatch.date.split("-").reverse().join("/")}.` });
  if (d.dbOk && !(process.env.SESSION_SECRET ?? "").length) alerts.push({ level: "Cảnh báo", title: "Cấu hình", text: "Thiếu SESSION_SECRET." });
  if (alerts.every((a) => a.level === "Thông tin")) alerts.unshift({ level: "Thông tin", title: "Hệ thống ổn định", text: "Cơ sở dữ liệu và phiên đăng nhập hoạt động bình thường." });

  return (
    <AdminShell
      active="/admin" username={session.username} role={session.staffRole}
      title="Trang tổng quan" subtitle="ADMIN DASHBOARD • GLOBAL FOOTBALL"
      actions={<div className="flex items-center gap-2"><span className={`rounded-md border px-2 py-1 text-xs font-bold ${d.dbOk ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-red-500/30 bg-red-500/10 text-red-400"}`}>{d.dbOk ? "● Hệ thống hoạt động" : "● Lỗi cơ sở dữ liệu"}</span><Link href="/" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold hover:bg-blue-500">Xem website</Link></div>}
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Tổng thành viên" value={d.members} sub={`+${d.membersToday} hôm nay`} icon="👥" />
        <Stat label="Đang trực tuyến" value={d.online} sub={`${d.onlineMembers} thành viên • 5 phút qua`} icon="🟢" />
        <Stat label="Tổng số trận đấu" value={matches.length} sub={`${matches.filter((m) => m.status === "finished").length} đã kết thúc`} icon="🗓" tone="text-slate-400" />
        <Stat label="Đang diễn ra" value={live.length} sub="trận đang đá" icon="⚡" tone="text-red-400" />
        <Stat label="Số giải đấu" value={leagues.length} sub="giải đang theo dõi" icon="🏆" tone="text-slate-400" />
        <Stat label="Số đội bóng" value={teams.length} sub="câu lạc bộ" icon="🛡" tone="text-slate-400" />
        <Stat label="Số cầu thủ" value={players.length} sub="trong cơ sở dữ liệu" icon="🏃" tone="text-slate-400" />
        <Stat label="Lượt truy cập" value={d.visits} sub={`+${d.visitsToday} hôm nay`} icon="📈" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_380px]">
        <Panel title="Biểu đồ hoạt động" subtitle="Lượt truy cập và đăng ký theo ngày, tuần, tháng">
          <ActivityChart data={d.chart} />
        </Panel>
        <Panel title="⚠ Cảnh báo hệ thống" subtitle="Cập nhật theo thời gian thực">
          <div className="space-y-3">{alerts.map((a, i) => (
            <div key={i} className={`rounded-lg border-l-4 p-3 ${LEVEL[a.level]}`}>
              <div className="flex items-center gap-2 text-sm font-bold text-white">{a.title}<span className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${LEVEL[a.level]}`}>{a.level}</span></div>
              <p className="mt-1 text-sm text-slate-300">{a.text}</p>
            </div>
          ))}</div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel title="Nhật ký hoạt động Admin" subtitle="12 thao tác gần nhất">
          {d.logs.length ? (
            <ul className="divide-y divide-white/5">{d.logs.map((l, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span><b className="text-blue-300">{l.actor}</b> <span className="text-slate-300">{l.action}</span></span>
                <span className="shrink-0 text-xs text-slate-500">{new Date(l.created_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</span>
              </li>
            ))}</ul>
          ) : <p className="text-sm text-slate-400">Chưa có hoạt động nào.</p>}
        </Panel>
        <Panel title="Vai trò & quyền hạn" subtitle="Số tài khoản theo từng vai trò">
          <div className="space-y-2">{ROLES.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-sm">
              <div className="flex items-center gap-3"><span className={`rounded-md border px-2 py-0.5 text-xs font-bold ${r.color}`}>{r.name}</span><span className="text-slate-300">{r.scope}</span></div>
              <b>{d.roleCounts[r.id] ?? 0}</b>
            </div>
          ))}
            <div className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400"><span>Thành viên thường</span><b>{d.roleCounts.member ?? 0}</b></div>
          </div>
          <Link href="/admin/roles" className="mt-3 inline-block text-sm text-blue-400">Xem chi tiết quyền →</Link>
        </Panel>
      </div>
    </AdminShell>
  );
}
