import Link from "next/link";
import { notFound } from "next/navigation";
import PublicShell from "@/components/PublicShell";
import { news, newsBySlug, formatDate, teamBySlug, leagueBySlug } from "@/lib/football";

export function generateStaticParams() {
  return news.map((n) => ({ slug: n.slug }));
}

export default async function NewsArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const n = newsBySlug(slug);
  if (!n) notFound();
  const t = n.team ? teamBySlug(n.team) : undefined;
  const lg = n.league ? leagueBySlug(n.league) : undefined;
  return (
    <PublicShell active="/news">
      <article className="mx-auto max-w-3xl">
        <Link href="/news" className="text-sm text-green-400">← Tin tức</Link>
        <p className="mt-4 text-xs font-bold uppercase text-green-400">{n.category} • {formatDate(n.date)}</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">{n.title}</h1>
        <p className="mt-4 text-lg text-slate-300">{n.excerpt}</p>
        <div className="mt-6 space-y-4 leading-relaxed text-slate-200">{n.body.map((p, i) => <p key={i}>{p}</p>)}</div>
        <div className="mt-8 flex flex-wrap gap-2">
          {t && <Link href={`/teams/${t.slug}`} className="rounded-full border border-white/10 px-3 py-1 text-sm hover:border-green-400">{t.name}</Link>}
          {lg && <Link href={`/leagues/${lg.slug}`} className="rounded-full border border-white/10 px-3 py-1 text-sm hover:border-green-400">{lg.name}</Link>}
        </div>
      </article>
    </PublicShell>
  );
}
