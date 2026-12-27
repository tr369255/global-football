import Link from "next/link";
import PublicShell, { Card } from "@/components/PublicShell";
import { TeamBadge } from "@/components/MatchRow";
import { players, teamBySlug } from "@/lib/football";

const POS: Record<string, string> = { GK: "TM", DF: "HV", MF: "TV", FW: "TĐ" };

export default function PlayersPage() {
  const list = [...players].sort((a, b) => b.goals - a.goals || b.rating - a.rating);
  return (
    <PublicShell active="/players" title="Cầu thủ" subtitle={`${list.length} cầu thủ, xếp theo số bàn thắng`}>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-xs uppercase text-slate-400"><tr className="border-b border-white/10"><th className="py-2 text-left">Cầu thủ</th><th className="text-left">Đội</th><th>VT</th><th>Tuổi</th><th>Trận</th><th>Bàn</th><th>Kiến tạo</th><th>Điểm</th></tr></thead>
            <tbody>
              {list.map((p) => {
                const t = teamBySlug(p.team)!;
                return (
                  <tr key={p.slug} className="border-b border-white/5 text-center">
                    <td className="py-2 text-left"><Link href={`/players/${p.slug}`} className="font-semibold hover:text-green-400">{p.name}</Link><div className="text-xs text-slate-500">{p.nationality}</div></td>
                    <td className="text-left"><Link href={`/teams/${t.slug}`} className="flex items-center gap-2 hover:text-green-400"><TeamBadge slug={t.slug} size={20} />{t.short}</Link></td>
                    <td>{POS[p.position]}</td><td>{p.age}</td><td>{p.appearances}</td><td className="font-black text-green-400">{p.goals}</td><td>{p.assists}</td><td>{p.rating.toFixed(1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </PublicShell>
  );
}
