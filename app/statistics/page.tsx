import Link from "next/link";
import PublicShell, { Card } from "@/components/PublicShell";
import { players, teams, matches, leagues, standings, teamBySlug } from "@/lib/football";

type Item = { key: string; href: string; name: string; sub: string; value: number | string };
function List({ items }: { items: Item[] }) {
  return (
    <ol className="space-y-1.5">{items.map((x, i) => (
      <li key={x.key} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
        <Link href={x.href} className="hover:text-green-400">{i + 1}. {x.name} <span className="text-xs text-slate-500">{x.sub}</span></Link><b className="text-green-400">{x.value}</b>
      </li>))}
    </ol>
  );
}

export default function StatisticsPage() {
  const done = matches.filter((m) => m.status === "finished");
  const goals = done.reduce((s, m) => s + m.homeScore! + m.awayScore!, 0);
  const homeWins = done.filter((m) => m.homeScore! > m.awayScore!).length;
  const draws = done.filter((m) => m.homeScore === m.awayScore).length;
  const scorers = [...players].sort((a, b) => b.goals - a.goals).slice(0, 10);
  const assists = [...players].sort((a, b) => b.assists - a.assists).slice(0, 10);
  const all = leagues.flatMap((l) => standings(l.slug));
  const attack = [...all].sort((a, b) => b.gf - a.gf).slice(0, 5);
  const defence = [...all].sort((a, b) => a.ga - b.ga).slice(0, 5);
  const perLeague = leagues.map((l) => {
    const ms = done.filter((m) => m.league === l.slug);
    return { l, avg: ms.reduce((s, m) => s + m.homeScore! + m.awayScore!, 0) / Math.max(1, ms.length) };
  });
  return (
    <PublicShell active="/statistics" title="Thống kê" subtitle={`${leagues.length} giải • ${teams.length} đội • ${done.length} trận đã đá`}>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Tổng bàn thắng", goals], ["Bàn/trận", (goals / done.length).toFixed(2)], ["Chủ nhà thắng", `${Math.round((homeWins / done.length) * 100)}%`], ["Tỷ lệ hòa", `${Math.round((draws / done.length) * 100)}%`]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/10 bg-[#0f1729] p-4 text-center"><div className="text-2xl font-black text-green-400">{v}</div><div className="text-xs text-slate-400">{k}</div></div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="⚽ Vua phá lưới"><List items={scorers.map((p) => ({ key: p.slug, href: `/players/${p.slug}`, name: p.name, sub: teamBySlug(p.team)!.short, value: p.goals }))} /></Card>
        <Card title="🅰 Kiến tạo"><List items={assists.map((p) => ({ key: p.slug, href: `/players/${p.slug}`, name: p.name, sub: teamBySlug(p.team)!.short, value: p.assists }))} /></Card>
        <Card title="🔥 Hàng công tốt nhất"><List items={attack.map((r) => ({ key: r.team, href: `/teams/${r.team}`, name: teamBySlug(r.team)!.name, sub: "bàn thắng", value: r.gf }))} /></Card>
        <Card title="🛡 Hàng thủ tốt nhất"><List items={defence.map((r) => ({ key: r.team, href: `/teams/${r.team}`, name: teamBySlug(r.team)!.name, sub: "bàn thua", value: r.ga }))} /></Card>
        <Card title="Bàn thắng trung bình mỗi trận theo giải" className="lg:col-span-2">
          <div className="space-y-3">{perLeague.map(({ l, avg }) => (
            <div key={l.slug}><div className="mb-1 flex justify-between text-sm"><span>{l.flag} {l.name}</span><b>{avg.toFixed(2)}</b></div>
              <div className="h-2 rounded-full bg-white/10"><div className="h-2 rounded-full" style={{ width: `${Math.min(100, (avg / 5) * 100)}%`, background: l.color }} /></div></div>
          ))}</div>
        </Card>
      </div>
    </PublicShell>
  );
}
