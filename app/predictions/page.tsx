import Link from "next/link";
import PublicShell from "@/components/PublicShell";
import { TeamBadge } from "@/components/MatchRow";
import { predictions, teamBySlug, leagueBySlug, formatDate } from "@/lib/football";

export default function PredictionsPage() {
  const list = predictions();
  return (
    <PublicShell active="/predictions" title="Phân tích & dự đoán" subtitle="Dựa trên bảng xếp hạng, phong độ 5 trận gần nhất và lợi thế sân nhà. Chỉ mang tính tham khảo.">
      <div className="grid gap-5 md:grid-cols-2">
        {list.map((p) => {
          const H = teamBySlug(p.match.home)!, A = teamBySlug(p.match.away)!, lg = leagueBySlug(p.match.league)!;
          return (
            <Link key={p.match.id} href={`/match/${p.match.id}`} className="rounded-2xl border border-white/10 bg-[#0f1729] p-5 transition hover:border-green-400">
              <p className="text-xs text-slate-400">{lg.flag} {lg.name} • {formatDate(p.match.date)} {p.match.kickoff}</p>
              <div className="mt-3 flex items-center justify-between gap-2 font-bold">
                <span className="flex items-center gap-2"><TeamBadge slug={H.slug} />{H.name}</span><span className="text-slate-500">vs</span><span className="flex items-center gap-2">{A.name}<TeamBadge slug={A.slug} /></span>
              </div>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full"><div className="bg-green-500" style={{ width: `${p.home}%` }} /><div className="bg-slate-500" style={{ width: `${p.draw}%` }} /><div className="bg-sky-500" style={{ width: `${p.away}%` }} /></div>
              <div className="mt-1 flex justify-between text-xs text-slate-300"><span>Thắng {p.home}%</span><span>Hòa {p.draw}%</span><span>Thắng {p.away}%</span></div>
              <p className="mt-3 text-sm">Dự đoán: <b className="text-green-400">{p.pick}</b> • Tỷ số <b>{p.score}</b></p>
              <p className="mt-1 text-xs text-slate-400">{p.note}</p>
            </Link>
          );
        })}
      </div>
    </PublicShell>
  );
}
