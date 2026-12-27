import PublicShell from "@/components/PublicShell";
import FavoritesClient, { type FavTeam } from "./FavoritesClient";
import { teams, leagueBySlug, matchesOfTeam, teamBySlug, formatDate } from "@/lib/football";

export default function FavoritesPage() {
  const data: FavTeam[] = teams.map((t) => {
    const ms = matchesOfTeam(t.slug);
    const last = ms.filter((m) => m.status !== "scheduled").at(-1);
    const next = ms.find((m) => m.status === "scheduled");
    const label = (m: typeof last) => m ? `${teamBySlug(m.home)!.short} ${m.status === "scheduled" ? "vs" : `${m.homeScore}-${m.awayScore}`} ${teamBySlug(m.away)!.short} (${formatDate(m.date)})` : null;
    return { slug: t.slug, name: t.name, short: t.short, color: t.color, league: leagueBySlug(t.league)!.name, last: label(last), next: label(next) };
  });
  return (
    <PublicShell title="Đội bóng yêu thích" subtitle="Lưu trên thiết bị này">
      <FavoritesClient teams={data} />
    </PublicShell>
  );
}
