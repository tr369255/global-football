"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Radio } from "lucide-react";
import { usePredict } from "@/components/predict/PredictProvider";
import { LEAGUE_FILTERS, type LeagueKey } from "@/lib/predict-data";
import HomeHeader from "./HomeHeader";
import LiveStrip from "./LiveStrip";
import HomeMatchCard from "./HomeMatchCard";

const STATUS_TABS = [
  { k: "now", label: "Đang đá" },
  { k: "finished", label: "Kết thúc" },
] as const;

export default function HomeClient() {
  const { matches, user } = usePredict();
  const [league, setLeague] = useState<"all" | LeagueKey>("all");
  const [status, setStatus] = useState<(typeof STATUS_TABS)[number]["k"]>("now");
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches
      .filter((m) => (status === "now" ? m.status !== "finished" : m.status === "finished"))
      .filter((m) => league === "all" || m.leagueKey === league)
      .filter((m) => !q || `${m.home} ${m.away} ${m.league}`.toLowerCase().includes(q))
      .sort((a, b) => (a.status === b.status ? (a.day ?? 0) - (b.day ?? 0) || (a.kickoff ?? "").localeCompare(b.kickoff ?? "") : a.status === "live" ? -1 : 1));
  }, [matches, league, status, query]);

  const pick = (id: string) => {
    setLeague("all"); setStatus("now"); setQuery("");
    setTimeout(() => document.getElementById(`match-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  return (
    <>
      <HomeHeader query={query} setQuery={setQuery} />
      <LiveStrip matches={matches} onPick={pick} />

      <div className="mx-auto max-w-7xl px-3 pt-3">
        {/* Hero thu gọn */}
        <div className="flex items-center gap-3 rounded-2xl border border-[#10B981]/25 bg-gradient-to-r from-[#0f2a22] to-[#101a30] p-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/15 text-2xl">⚽</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black leading-tight">THẾ GIỚI BÓNG ĐÁ <span className="text-[#10B981]">TRONG TẦM TAY</span></p>
            <p className="truncate text-xs text-slate-400">{user ? "Dự đoán miễn phí bằng điểm ảo" : "Đăng nhập để tham gia dự đoán bằng điểm ảo"}</p>
          </div>
          <Link href={user ? "/predictions" : "/login"} className="flex h-10 shrink-0 items-center gap-0.5 rounded-lg bg-[#10B981] px-3 text-xs font-black text-black">{user ? "Xem" : "Đăng nhập"}<ChevronRight size={14} /></Link>
        </div>

        {/* Bộ lọc giải đấu */}
        <div className="-mx-3 mt-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
          {LEAGUE_FILTERS.map((f) => {
            const on = league === f.key;
            return (
              <button key={f.key} onClick={() => setLeague(f.key)} className={`h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition ${on ? "border-[#10B981] bg-[#10B981] text-black" : "border-[#1E293B] bg-[#131A2A] text-slate-300"}`}>{f.label}</button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <h2 className="flex min-w-0 items-center gap-2 text-[13px] font-black leading-tight uppercase tracking-wide"><Radio size={16} className="text-[#EF4444]" />{status === "now" ? "Trận đang diễn ra & sắp đấu" : "Trận đã kết thúc"} ({list.length})</h2>
          <div className="flex shrink-0 rounded-lg bg-[#131A2A] p-0.5 text-xs font-bold">
            {STATUS_TABS.map((t) => <button key={t.k} onClick={() => setStatus(t.k)} className={`h-9 whitespace-nowrap rounded-md px-2.5 ${status === t.k ? "bg-[#1E293B] text-white" : "text-slate-400"}`}>{t.label}</button>)}
          </div>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((m) => <HomeMatchCard key={m.id} m={m} />)}
        </div>
        {!list.length && <p className="rounded-2xl border border-dashed border-[#1E293B] p-8 text-center text-sm text-slate-400">Không có trận nào phù hợp.</p>}
      </div>
    </>
  );
}
