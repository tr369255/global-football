import PublicShell, { Card } from "@/components/PublicShell";
import StandingsTable from "@/components/StandingsTable";
import { leagues } from "@/lib/football";

export default function StandingsPage() {
  return (
    <PublicShell active="/standings" title="Bảng xếp hạng" subtitle="T: thắng • H: hòa • B: thua • HS: hiệu số • Đ: điểm">
      <div className="mb-5 flex flex-wrap gap-2">
        {leagues.map((l) => <a key={l.slug} href={`#${l.slug}`} className="rounded-full border border-white/10 px-3 py-1 text-sm hover:border-green-400">{l.flag} {l.name}</a>)}
      </div>
      <div className="space-y-5">
        {leagues.map((l) => <div id={l.slug} key={l.slug} className="scroll-mt-32"><Card title={`${l.flag} ${l.name}`}><StandingsTable league={l.slug} /></Card></div>)}
      </div>
    </PublicShell>
  );
}
