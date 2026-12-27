import PublicShell, { Card } from "@/components/PublicShell";
import MatchRow from "@/components/MatchRow";
import { fixtures, formatDate } from "@/lib/football";

export default function FixturesPage() {
  const list = fixtures();
  const days = [...new Set(list.map((m) => m.date))];
  return (
    <PublicShell active="/fixtures" title="Lịch thi đấu" subtitle={`${list.length} trận sắp diễn ra`}>
      <div className="space-y-5">
        {days.map((d) => (
          <Card key={d} title={`📅 ${formatDate(d)}`}>
            <div className="divide-y divide-white/5">{list.filter((m) => m.date === d).map((m) => <MatchRow key={m.id} m={m} showLeague />)}</div>
          </Card>
        ))}
      </div>
    </PublicShell>
  );
}
