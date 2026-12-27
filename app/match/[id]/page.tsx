import Link from "next/link";
import { notFound } from "next/navigation";
import PublicShell, { Card } from "@/components/PublicShell";
import { TeamBadge } from "@/components/MatchRow";
import { matches, matchById, teamBySlug, leagueBySlug, formatDate, predictions } from "@/lib/football";

export function generateStaticParams() {
  return matches.map((m) => ({ id: m.id }));
}

const ICON = { goal: "⚽", yellow: "🟨", red: "🟥" };

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = matchById(id);
  if (!m) notFound();
  const H = teamBySlug(m.home)!, A = teamBySlug(m.away)!, lg = leagueBySlug(m.league)!;
  const pred = predictions().find((p) => p.match.id === m.id);
  const rows: [string, [number, number], string?][] = m.stats ? [
    ["Kiểm soát bóng", m.stats.possession, "%"], ["Dứt điểm", m.stats.shots], ["Trúng đích", m.stats.shotsOnTarget],
    ["Phạt góc", m.stats.corners], ["Phạm lỗi", m.stats.fouls], ["Thẻ vàng", m.stats.yellow], ["Thẻ đỏ", m.stats.red],
  ] : [];
  return (
    <PublicShell>
      <div className="mb-6 rounded-2xl border border-white/10 bg-gradient-to-r from-[#102b25] to-[#101b31] p-6">
        <p className="text-center text-sm text-slate-300"><Link href={`/leagues/${lg.slug}`} className="hover:text-green-400">{lg.flag} {lg.name}</Link> • Vòng {m.round} • {formatDate(m.date)} {m.kickoff} • {m.venue}</p>
        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <Link href={`/teams/${H.slug}`} className="flex flex-col items-center gap-2 text-center font-bold hover:text-green-400"><TeamBadge slug={H.slug} size={56} />{H.name}</Link>
          <div className="text-center">
            <div className="text-5xl font-black">{m.status === "scheduled" ? "vs" : `${m.homeScore} - ${m.awayScore}`}</div>
            <div className={`mt-2 text-sm font-bold ${m.status === "live" ? "text-red-400" : "text-slate-400"}`}>{m.status === "live" ? `● ĐANG ĐÁ ${m.minute}'` : m.status === "finished" ? "Kết thúc" : "Chưa diễn ra"}</div>
          </div>
          <Link href={`/teams/${A.slug}`} className="flex flex-col items-center gap-2 text-center font-bold hover:text-green-400"><TeamBadge slug={A.slug} size={56} />{A.name}</Link>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Diễn biến">
          {m.events.length ? (
            <ul className="space-y-2">{m.events.map((e, i) => (
              <li key={i} className={`flex items-center gap-2 text-sm ${e.team === "away" ? "flex-row-reverse text-right" : ""}`}>
                <span className="w-10 shrink-0 rounded bg-white/10 py-0.5 text-center text-xs font-bold">{e.minute}&apos;</span><span>{ICON[e.type]}</span><span>{e.player}</span>
              </li>))}
            </ul>
          ) : <p className="text-sm text-slate-400">{m.status === "scheduled" ? "Trận đấu chưa bắt đầu." : "Chưa có sự kiện."}</p>}
        </Card>
        <Card title={m.stats ? "Thống kê trận đấu" : "Dự đoán"}>
          {m.stats ? (
            <div className="space-y-3">{rows.map(([label, [h, a], unit]) => {
              const total = h + a || 1;
              return (
                <div key={label}>
                  <div className="mb-1 flex justify-between text-sm"><b>{h}{unit}</b><span className="text-slate-400">{label}</span><b>{a}{unit}</b></div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-white/10"><div className="bg-green-500" style={{ width: `${(h / total) * 100}%` }} /><div className="bg-sky-500" style={{ width: `${(a / total) * 100}%` }} /></div>
                </div>
              );
            })}</div>
          ) : pred ? (
            <div className="space-y-3 text-sm">
              <div className="flex h-3 overflow-hidden rounded-full"><div className="bg-green-500" style={{ width: `${pred.home}%` }} /><div className="bg-slate-500" style={{ width: `${pred.draw}%` }} /><div className="bg-sky-500" style={{ width: `${pred.away}%` }} /></div>
              <div className="flex justify-between"><span>{H.short} {pred.home}%</span><span>Hòa {pred.draw}%</span><span>{A.short} {pred.away}%</span></div>
              <p>Dự đoán: <b className="text-green-400">{pred.pick}</b> • Tỷ số: <b>{pred.score}</b></p>
              <p className="text-slate-400">{pred.note}</p>
            </div>
          ) : <p className="text-sm text-slate-400">Chưa có dữ liệu.</p>}
        </Card>
      </div>
    </PublicShell>
  );
}
