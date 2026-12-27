import { notFound } from "next/navigation";
import PublicShell, { Card } from "@/components/PublicShell";
import MatchRow from "@/components/MatchRow";
import StandingsTable from "@/components/StandingsTable";
import { leagues, leagueBySlug, matches, players, teamBySlug } from "@/lib/football";
import Link from "next/link";

export function generateStaticParams() {
  return leagues.map((l) => ({ slug: l.slug }));
}

export default async function LeaguePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lg = leagueBySlug(slug);
  if (!lg) notFound();
  const ms = matches.filter((m) => m.league === slug);
  const upcoming = ms.filter((m) => m.status !== "finished").slice(0, 6);
  const recent = ms.filter((m) => m.status === "finished").slice(-6).reverse();
  const scorers = players.filter((p) => teamBySlug(p.team)!.league === slug).sort((a, b) => b.goals - a.goals).slice(0, 5);
  return (
    <PublicShell active="/leagues" title={`${lg.flag} ${lg.name}`} subtitle={lg.country}>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card title="Bảng xếp hạng"><StandingsTable league={slug} /></Card>
        <Card title="Vua phá lưới">
          <ol className="space-y-2">{scorers.map((p, i) => (
            <li key={p.slug} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
              <Link href={`/players/${p.slug}`} className="hover:text-green-400">{i + 1}. {p.name}<span className="ml-1 text-xs text-slate-500">{teamBySlug(p.team)!.short}</span></Link>
              <b className="text-green-400">{p.goals}</b>
            </li>))}
          </ol>
        </Card>
        <Card title="Sắp diễn ra / Đang đá"><div className="divide-y divide-white/5">{upcoming.map((m) => <MatchRow key={m.id} m={m} showDate />)}</div></Card>
        <Card title="Kết quả gần đây"><div className="divide-y divide-white/5">{recent.map((m) => <MatchRow key={m.id} m={m} showDate />)}</div></Card>
      </div>
    </PublicShell>
  );
}
