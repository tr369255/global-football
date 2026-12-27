import Link from "next/link";
import { notFound } from "next/navigation";
import PublicShell, { Card } from "@/components/PublicShell";
import MatchRow, { TeamBadge } from "@/components/MatchRow";
import { players, playerBySlug, teamBySlug, leagueBySlug, matches } from "@/lib/football";

export function generateStaticParams() {
  return players.map((p) => ({ slug: p.slug }));
}

const POS: Record<string, string> = { GK: "Thủ môn", DF: "Hậu vệ", MF: "Tiền vệ", FW: "Tiền đạo" };

export default async function PlayerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = playerBySlug(slug);
  if (!p) notFound();
  const t = teamBySlug(p.team)!;
  const lg = leagueBySlug(t.league)!;
  const scored = matches.filter((m) => m.events.some((e) => e.type === "goal" && e.player === p.name));
  return (
    <PublicShell active="/players">
      <div className="mb-6 flex flex-wrap items-center gap-5 rounded-2xl border border-white/10 bg-[#0f1729] p-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-full text-3xl font-black" style={{ background: t.color }}>{p.number}</div>
        <div>
          <h1 className="text-3xl font-black">{p.name}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-400"><TeamBadge slug={t.slug} size={20} /><Link href={`/teams/${t.slug}`} className="hover:text-green-400">{t.name}</Link> • {lg.name}</p>
          <p className="text-sm text-slate-400">{POS[p.position]} • {p.nationality} • {p.age} tuổi</p>
        </div>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Số trận", p.appearances], ["Bàn thắng", p.goals], ["Kiến tạo", p.assists], ["Điểm đánh giá", p.rating.toFixed(1)]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/10 bg-[#0f1729] p-4 text-center"><div className="text-2xl font-black text-green-400">{v}</div><div className="text-xs text-slate-400">{k}</div></div>
        ))}
      </div>
      <Card title="Các trận có bàn thắng">
        {scored.length ? <div className="divide-y divide-white/5">{scored.map((m) => <MatchRow key={m.id} m={m} showDate />)}</div> : <p className="text-sm text-slate-400">Chưa ghi bàn mùa này.</p>}
      </Card>
    </PublicShell>
  );
}
