import Link from "next/link";
import { formatDate, leagueBySlug, teamBySlug, type Match } from "@/lib/football";

export function TeamBadge({ slug, size = 28 }: { slug: string; size?: number }) {
  const t = teamBySlug(slug)!;
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white ring-1 ring-white/20"
      style={{ width: size, height: size, background: t.color }}
    >
      {t.short.slice(0, 3)}
    </span>
  );
}

export default function MatchRow({ m, showLeague = false, showDate = false }: { m: Match; showLeague?: boolean; showDate?: boolean }) {
  const H = teamBySlug(m.home)!, A = teamBySlug(m.away)!;
  const lg = leagueBySlug(m.league)!;
  return (
    <Link href={`/match/${m.id}`} className="grid grid-cols-[72px_1fr_64px_1fr] items-center gap-2 rounded-xl px-3 py-3 transition hover:bg-white/5 sm:grid-cols-[96px_1fr_72px_1fr]">
      <div className="text-xs">
        {m.status === "live" ? (
          <span className="inline-flex items-center gap-1 font-bold text-red-400"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />{m.minute}&apos;</span>
        ) : m.status === "finished" ? (
          <span className="font-semibold text-slate-400">KT</span>
        ) : (
          <span className="font-semibold text-slate-300">{m.kickoff}</span>
        )}
        {showDate && <div className="text-slate-500">{formatDate(m.date)}</div>}
        {showLeague && <div className="truncate text-slate-500">{lg.flag} {lg.name}</div>}
      </div>
      <div className="flex items-center justify-end gap-2 text-right text-sm font-semibold"><span className="truncate">{H.name}</span><TeamBadge slug={H.slug} size={24} /></div>
      <div className={`rounded-lg py-1 text-center font-black ${m.status === "live" ? "bg-red-500/15 text-red-300" : m.status === "finished" ? "bg-white/10" : "bg-white/5 text-slate-400"}`}>
        {m.status === "scheduled" ? "vs" : `${m.homeScore} - ${m.awayScore}`}
      </div>
      <div className="flex items-center gap-2 text-sm font-semibold"><TeamBadge slug={A.slug} size={24} /><span className="truncate">{A.name}</span></div>
    </Link>
  );
}
