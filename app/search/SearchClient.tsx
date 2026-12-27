"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type SearchItem = { type: "Đội bóng" | "Cầu thủ" | "Giải đấu" | "Tin tức"; title: string; sub: string; href: string };

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();

export default function SearchClient({ items }: { items: SearchItem[] }) {
  const [q, setQ] = useState("");
  useEffect(() => {
    const init = new URLSearchParams(window.location.search).get("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (init) setQ(init);
  }, []);
  const results = useMemo(() => {
    const k = norm(q.trim());
    if (k.length < 2) return [];
    return items.filter((i) => norm(`${i.title} ${i.sub}`).includes(k)).slice(0, 40);
  }, [q, items]);
  return (
    <div>
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm đội bóng, cầu thủ, giải đấu, tin tức..."
        className="w-full rounded-xl border border-white/10 bg-[#0f1729] px-5 py-4 text-lg outline-none focus:border-green-400"
      />
      <div className="mt-5 space-y-2">
        {q.trim().length >= 2 && results.length === 0 && <p className="text-slate-400">Không tìm thấy kết quả cho “{q}”.</p>}
        {results.map((r) => (
          <Link key={r.href} href={r.href} className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0f1729] px-4 py-3 hover:border-green-400">
            <span><b>{r.title}</b><span className="ml-2 text-sm text-slate-400">{r.sub}</span></span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{r.type}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
