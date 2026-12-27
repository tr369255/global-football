import PublicShell from "@/components/PublicShell";
import SearchClient, { type SearchItem } from "./SearchClient";
import { teams, players, leagues, news, teamBySlug, leagueBySlug } from "@/lib/football";

export default function SearchPage() {
  const items: SearchItem[] = [
    ...teams.map((t) => ({ type: "Đội bóng" as const, title: t.name, sub: `${leagueBySlug(t.league)!.name} • ${t.city}`, href: `/teams/${t.slug}` })),
    ...players.map((p) => ({ type: "Cầu thủ" as const, title: p.name, sub: `${teamBySlug(p.team)!.name} • ${p.nationality}`, href: `/players/${p.slug}` })),
    ...leagues.map((l) => ({ type: "Giải đấu" as const, title: l.name, sub: l.country, href: `/leagues/${l.slug}` })),
    ...news.map((n) => ({ type: "Tin tức" as const, title: n.title, sub: n.category, href: `/news/${n.slug}` })),
  ];
  return (
    <PublicShell title="Tìm kiếm" subtitle="Gõ ít nhất 2 ký tự, có thể gõ không dấu">
      <SearchClient items={items} />
    </PublicShell>
  );
}
