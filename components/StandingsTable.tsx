import Link from "next/link";
import { standings, teamBySlug } from "@/lib/football";
import { TeamBadge } from "@/components/MatchRow";

const formColor = { W: "bg-green-500", D: "bg-slate-500", L: "bg-red-500" };

export default function StandingsTable({ league }: { league: string }) {
  const rows = standings(league);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="text-xs uppercase text-slate-400">
          <tr className="border-b border-white/10">
            <th className="py-2 text-left">#</th><th className="text-left">Đội</th><th>Tr</th><th>T</th><th>H</th><th>B</th><th>HS</th><th>Đ</th><th className="text-left">Phong độ</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const t = teamBySlug(r.team)!;
            return (
              <tr key={r.team} className="border-b border-white/5 text-center">
                <td className={`py-2 text-left font-bold ${i < 2 ? "text-green-400" : i === rows.length - 1 ? "text-red-400" : "text-slate-400"}`}>{i + 1}</td>
                <td className="text-left"><Link href={`/teams/${t.slug}`} className="flex items-center gap-2 font-semibold hover:text-green-400"><TeamBadge slug={t.slug} size={22} />{t.name}</Link></td>
                <td>{r.played}</td><td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td>
                <td>{r.gd > 0 ? `+${r.gd}` : r.gd}</td><td className="font-black">{r.points}</td>
                <td><div className="flex gap-1">{r.form.map((f, j) => <span key={j} className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${formColor[f]}`}>{f === "W" ? "T" : f === "D" ? "H" : "B"}</span>)}</div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
