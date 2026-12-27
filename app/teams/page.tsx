import Link from "next/link";
import PublicShell, { Card } from "@/components/PublicShell";
import { TeamBadge } from "@/components/MatchRow";
import FavoriteButton from "@/components/FavoriteButton";
import { leagues, teamsOf } from "@/lib/football";

export default function TeamsPage() {
  return (
    <PublicShell active="/teams" title="Đội bóng" subtitle="Bấm ☆ để thêm vào đội yêu thích">
      <div className="space-y-5">
        {leagues.map((l) => (
          <Card key={l.slug} title={`${l.flag} ${l.name}`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {teamsOf(l.slug).map((t) => (
                <div key={t.slug} className="flex items-center justify-between rounded-xl bg-white/5 p-3">
                  <Link href={`/teams/${t.slug}`} className="flex items-center gap-3 hover:text-green-400">
                    <TeamBadge slug={t.slug} size={40} />
                    <div><div className="font-bold">{t.name}</div><div className="text-xs text-slate-400">{t.city} • {t.stadium}</div></div>
                  </Link>
                  <FavoriteButton team={t.slug} compact />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </PublicShell>
  );
}
