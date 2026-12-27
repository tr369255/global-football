import Link from "next/link";
import PublicShell, { Card } from "@/components/PublicShell";
import MatchRow from "@/components/MatchRow";
import { leagues, matches, TODAY, formatDate } from "@/lib/football";

export default function LivePage() {
  const today = matches.filter((m) => m.date === TODAY);
  const live = today.filter((m) => m.status === "live");
  return (
    <PublicShell active="/live" title="Tỷ số trực tiếp" subtitle={`${live.length} trận đang diễn ra • ${formatDate(TODAY)}`}>
      <div className="mb-4 flex justify-end">
        <Link href="/bongda" className="rounded-lg bg-green-500 px-4 py-2 text-sm font-bold text-black hover:bg-green-400">Mở Livescore chi tiết →</Link>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {leagues.map((lg) => {
          const ms = today.filter((m) => m.league === lg.slug);
          if (!ms.length) return null;
          return (
            <Card key={lg.slug} title={`${lg.flag} ${lg.name}`} action={<Link href={`/leagues/${lg.slug}`} className="text-xs text-green-400">Xem giải →</Link>}>
              <div className="divide-y divide-white/5">{ms.map((m) => <MatchRow key={m.id} m={m} />)}</div>
            </Card>
          );
        })}
      </div>
    </PublicShell>
  );
}
