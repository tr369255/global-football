import Link from "next/link";
import PublicShell from "@/components/PublicShell";
import { leagues, standings, teamBySlug, teamsOf, matches } from "@/lib/football";

export default function LeaguesPage() {
  return (
    <PublicShell active="/leagues" title="Giải đấu" subtitle={`${leagues.length} giải hàng đầu châu Âu`}>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {leagues.map((lg) => {
          const leader = teamBySlug(standings(lg.slug)[0].team)!;
          const played = matches.filter((m) => m.league === lg.slug && m.status === "finished").length;
          return (
            <Link key={lg.slug} href={`/leagues/${lg.slug}`} className="rounded-2xl border border-white/10 bg-[#0f1729] p-6 transition hover:border-green-400" style={{ borderTopColor: lg.color, borderTopWidth: 4 }}>
              <div className="text-4xl">{lg.flag}</div>
              <h2 className="mt-4 text-xl font-black">{lg.name}</h2>
              <p className="text-sm text-slate-400">{lg.country}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-white/5 p-2"><div className="text-lg font-black">{teamsOf(lg.slug).length}</div>Đội</div>
                <div className="rounded-lg bg-white/5 p-2"><div className="text-lg font-black">{played}</div>Trận đã đá</div>
                <div className="rounded-lg bg-white/5 p-2"><div className="truncate text-sm font-black">{leader.short}</div>Dẫn đầu</div>
              </div>
            </Link>
          );
        })}
      </div>
    </PublicShell>
  );
}
