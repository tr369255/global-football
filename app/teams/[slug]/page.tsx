import Link from "next/link";
import { notFound } from "next/navigation";
import PublicShell, { Card } from "@/components/PublicShell";
import MatchRow, { TeamBadge } from "@/components/MatchRow";
import FavoriteButton from "@/components/FavoriteButton";
import { teams, teamBySlug, leagueBySlug, playersOf, matchesOfTeam, standings, news } from "@/lib/football";

export function generateStaticParams() {
  return teams.map((t) => ({ slug: t.slug }));
}

const POS: Record<string, string> = { GK: "Thủ môn", DF: "Hậu vệ", MF: "Tiền vệ", FW: "Tiền đạo" };

export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = teamBySlug(slug);
  if (!t) notFound();
  const lg = leagueBySlug(t.league)!;
  const table = standings(t.league);
  const row = table.find((r) => r.team === slug)!;
  const ms = matchesOfTeam(slug);
  const related = news.filter((n) => n.team === slug);
  return (
    <PublicShell active="/teams">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0f1729] p-6" style={{ borderLeft: `6px solid ${t.color}` }}>
        <div className="flex items-center gap-4">
          <TeamBadge slug={slug} size={64} />
          <div>
            <h1 className="text-3xl font-black">{t.name}</h1>
            <p className="text-sm text-slate-400"><Link href={`/leagues/${lg.slug}`} className="hover:text-green-400">{lg.flag} {lg.name}</Link> • {t.city} • Thành lập {t.founded}</p>
            <p className="text-sm text-slate-400">HLV: {t.coach} • Sân: {t.stadium}</p>
          </div>
        </div>
        <FavoriteButton team={slug} />
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[["Hạng", `${table.indexOf(row) + 1}`], ["Điểm", row.points], ["Thắng", row.won], ["Bàn thắng", row.gf], ["Bàn thua", row.ga]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/10 bg-[#0f1729] p-4 text-center"><div className="text-2xl font-black text-green-400">{v}</div><div className="text-xs text-slate-400">{k}</div></div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Cầu thủ nổi bật">
          <div className="space-y-2">{playersOf(slug).map((p) => (
            <Link key={p.slug} href={`/players/${p.slug}`} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm hover:bg-white/10">
              <span><b className="mr-2 text-slate-400">#{p.number}</b>{p.name} <span className="text-xs text-slate-500">{POS[p.position]}</span></span>
              <span className="text-xs text-slate-300">⚽ {p.goals} • 🅰 {p.assists}</span>
            </Link>))}
          </div>
        </Card>
        <Card title="Các trận đấu"><div className="max-h-[420px] divide-y divide-white/5 overflow-y-auto">{ms.map((m) => <MatchRow key={m.id} m={m} showDate />)}</div></Card>
        {related.length > 0 && (
          <Card title="Tin liên quan" className="lg:col-span-2">
            {related.map((n) => <Link key={n.slug} href={`/news/${n.slug}`} className="block rounded-lg px-3 py-2 hover:bg-white/5">📰 {n.title}</Link>)}
          </Card>
        )}
      </div>
    </PublicShell>
  );
}
