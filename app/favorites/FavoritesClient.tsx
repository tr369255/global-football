"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readFavorites, FAV_KEY } from "@/components/FavoriteButton";

export type FavTeam = { slug: string; name: string; league: string; color: string; short: string; next: string | null; last: string | null };

export default function FavoritesClient({ teams }: { teams: FavTeam[] }) {
  const [favs, setFavs] = useState<string[] | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFavs(readFavorites());
  }, []);
  function remove(slug: string) {
    const next = (favs ?? []).filter((x) => x !== slug);
    localStorage.setItem(FAV_KEY, JSON.stringify(next));
    setFavs(next);
  }
  if (favs === null) return null;
  const list = teams.filter((t) => favs.includes(t.slug));
  if (!list.length)
    return (
      <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-slate-400">
        Bạn chưa có đội yêu thích. Vào <Link href="/teams" className="text-green-400">Đội bóng</Link> và bấm ☆ để thêm.
      </div>
    );
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((t) => (
        <div key={t.slug} className="rounded-2xl border border-white/10 bg-[#0f1729] p-5" style={{ borderTop: `4px solid ${t.color}` }}>
          <div className="flex items-center justify-between">
            <Link href={`/teams/${t.slug}`} className="text-lg font-black hover:text-green-400">{t.name}</Link>
            <button onClick={() => remove(t.slug)} className="text-sm text-amber-300 hover:text-red-400">★ Bỏ</button>
          </div>
          <p className="text-xs text-slate-400">{t.league}</p>
          {t.last && <p className="mt-3 text-sm"><span className="text-slate-400">Gần nhất:</span> {t.last}</p>}
          {t.next && <p className="mt-1 text-sm"><span className="text-slate-400">Tiếp theo:</span> {t.next}</p>}
        </div>
      ))}
    </div>
  );
}
