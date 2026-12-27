import PublicShell, { Card } from "@/components/PublicShell";
import MatchRow from "@/components/MatchRow";
import { results, formatDate } from "@/lib/football";

export default function ResultsPage() {
  const list = results();
  const days = [...new Set(list.map((m) => m.date))];
  return (
    <PublicShell active="/results" title="Kết quả" subtitle={`${list.length} trận đã kết thúc`}>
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
