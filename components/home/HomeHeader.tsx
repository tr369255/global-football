"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, Coins, Menu, Search, X } from "lucide-react";
import AuthButtons from "@/components/AuthButtons";
import { NavLinks, isGame } from "@/components/NavProvider";
import { usePredict } from "@/components/predict/PredictProvider";
import { fmt } from "@/lib/predict-data";
import { ViewToggles } from "@/components/UiPrefs";

export default function HomeHeader({ query, setQuery }: { query: string; setQuery: (q: string) => void }) {
  const { user, points } = usePredict();
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-[#1E293B] bg-[#0B0F19]/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl">⚽</span>
          <span className="leading-none"><span className="block text-sm font-black tracking-tight">GLOBAL</span><span className="block text-xs font-black text-[#10B981]">FOOTBALL</span></span>
        </Link>
        <div className="ml-auto flex items-center gap-1.5">
          <ViewToggles />
          {user ? (
            <span title="Điểm ảo miễn phí – không nạp, không rút, không quy đổi" className="flex h-9 items-center gap-1.5 rounded-full border border-[#1E293B] bg-[#131A2A] px-3 text-sm">
              <Coins size={16} className="text-amber-400" /><b className="tabular-nums">{fmt(points)}</b><span className="text-xs text-slate-400">điểm</span>
            </span>
          ) : (
            <Link href="/login" className="flex h-9 items-center rounded-full bg-[#10B981] px-4 text-sm font-black text-black">Đăng nhập</Link>
          )}
          {user && <Link href="/profile" aria-label="Thông báo" className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 hover:bg-white/5"><Bell size={20} /></Link>}
          <button onClick={() => setSearch((s) => !s)} aria-label="Tìm kiếm" className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 hover:bg-white/5"><Search size={20} /></button>
          <button onClick={() => setMenu(true)} aria-label="Menu" className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 hover:bg-white/5"><Menu size={22} /></button>
        </div>
      </div>
      {search && (
        <div className="mx-auto max-w-7xl px-3 pb-3">
          <div className="flex h-11 items-center gap-2 rounded-xl border border-[#1E293B] bg-[#131A2A] px-3 focus-within:border-[#10B981]">
            <Search size={18} className="text-slate-500" />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm đội bóng, giải đấu..." className="h-full flex-1 bg-transparent text-base outline-none" />
            {query && <button onClick={() => setQuery("")} aria-label="Xóa"><X size={18} className="text-slate-400" /></button>}
          </div>
        </div>
      )}
      {menu && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMenu(false)} />
          <nav className="absolute right-0 top-0 flex h-full w-72 max-w-[85%] flex-col bg-[#131A2A] p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><b className="text-lg">Menu</b><button onClick={() => setMenu(false)} className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5"><X size={20} /></button></div>
            <div className="flex flex-col gap-1 overflow-y-auto">
              <p className="px-3 pb-1 text-xs font-bold uppercase text-slate-500">Trò chơi</p>
              <NavLinks
                filter={(m) => isGame(m.href)}
                onClick={() => setMenu(false)}
                className={(active) => `flex h-12 items-center rounded-lg px-3 font-semibold hover:bg-white/5 ${active ? "text-[#10B981]" : "text-slate-200"}`}
                lockedClassName="flex h-12 cursor-not-allowed items-center rounded-lg px-3 font-semibold text-slate-500"
              />
              <p className="mt-3 px-3 pb-1 text-xs font-bold uppercase text-slate-500">Danh mục</p>
              <NavLinks
                filter={(m) => !isGame(m.href)}
                onClick={() => setMenu(false)}
                className={(active) => `flex h-12 items-center rounded-lg px-3 font-semibold hover:bg-white/5 ${active ? "text-[#10B981]" : "text-slate-200"}`}
                lockedClassName="flex h-12 cursor-not-allowed items-center rounded-lg px-3 font-semibold text-slate-500"
              />
            </div>
            <div className="mt-auto border-t border-[#1E293B] pt-4"><AuthButtons /></div>
          </nav>
        </div>
      )}
    </header>
  );
}
