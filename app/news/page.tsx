import Link from "next/link";
import PublicShell from "@/components/PublicShell";
import { news, formatDate } from "@/lib/football";

export default function NewsPage() {
  const [top, ...rest] = news;
  return (
    <PublicShell active="/news" title="Tin tức" subtitle="Tin mới nhất từ các giải đấu hàng đầu">
      <Link href={`/news/${top.slug}`} className="mb-6 block rounded-2xl border border-white/10 bg-gradient-to-r from-[#102b25] to-[#101b31] p-8 transition hover:border-green-400">
        <span className="rounded-full bg-green-500 px-3 py-1 text-xs font-bold text-black">{top.category}</span>
        <h2 className="mt-4 text-2xl font-black sm:text-3xl">{top.title}</h2>
        <p className="mt-2 text-slate-300">{top.excerpt}</p>
        <p className="mt-3 text-xs text-slate-400">{formatDate(top.date)}</p>
      </Link>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((n) => (
          <Link key={n.slug} href={`/news/${n.slug}`} className="rounded-2xl border border-white/10 bg-[#0f1729] p-5 transition hover:border-green-400">
            <span className="text-xs font-bold text-green-400">{n.category}</span>
            <h3 className="mt-2 font-bold">{n.title}</h3>
            <p className="mt-2 text-sm text-slate-400">{n.excerpt}</p>
            <p className="mt-3 text-xs text-slate-500">{formatDate(n.date)}</p>
          </Link>
        ))}
      </div>
    </PublicShell>
  );
}
