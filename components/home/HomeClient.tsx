"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Radio } from "lucide-react";
import { usePredict } from "@/components/predict/PredictProvider";
import LeagueSidebar, { filterMatches, type LeagueFilterState } from "@/components/predict/LeagueSidebar";
import HomeHeader from "./HomeHeader";
import LiveStrip from "./LiveStrip";
import HomeMatchCard from "./HomeMatchCard";

export default function HomeClient() {
  const { publicMatches: matches, visibleLeagues: leagues, user } = usePredict();
  const [f, setF] = useState<LeagueFilterState>({ league: "all", status: "all", query: "" });
  const query = f.query;
  const setQuery = (q: string) => setF((cur) => ({ ...cur, query: q }));

  const list = useMemo(() => filterMatches(matches, f), [matches, f]);
  const heading = f.status === "live" ? "Trận đang diễn ra" : f.status === "upcoming" ? "Trận sắp đá" : f.status === "finished" ? "Trận đã kết thúc" : "Tất cả trận đấu";
  const leagueLabel = f.league === "all" ? "" : ` • ${leagues.find((l) => l.key === f.league)?.label ?? ""}`;

  const pick = (id: string) => {
    setF({ league: "all", status: "all", query: "" });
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

        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start">
          <LeagueSidebar matches={matches} leagues={leagues} value={f} onChange={setF} />

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex min-w-0 items-center gap-2 text-[13px] font-black leading-tight uppercase tracking-wide"><Radio size={16} className="text-[#EF4444]" /><span className="truncate">{heading}{leagueLabel} ({list.length})</span></h2>
            </div>
            <div className="gf-grid mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {list.map((m) => <HomeMatchCard key={m.id} m={m} />)}
            </div>
            {!list.length && <p className="mt-3 rounded-2xl border border-dashed border-[#1E293B] p-8 text-center text-sm text-slate-400">Không có trận nào phù hợp.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
