"use client";

import { useState } from "react";
import { usePredict } from "./PredictProvider";
import MatchCard from "./MatchCard";

const TABS = [
  { k: "live", label: "Trực tiếp" },
  { k: "upcoming", label: "Sắp diễn ra" },
  { k: "finished", label: "Kết thúc" },
] as const;

export default function WatchCenter() {
  const { publicMatches: matches } = usePredict();
  const [tab, setTab] = useState<(typeof TABS)[number]["k"]>("live");
  const list = matches.filter((m) => m.status === tab);
  return (
    <section id="scores" className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm font-bold tracking-widest text-[#00C853]">WATCH CENTER</p>
      <h2 className="mb-5 mt-1 text-3xl font-black">TỶ SỐ & TRẬN ĐẤU</h2>
      <div className="mb-5 flex gap-2">
        {TABS.map((t) => {
          const n = matches.filter((m) => m.status === t.k).length;
          const on = tab === t.k;
          return (
            <button key={t.k} onClick={() => setTab(t.k)} className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold ${on ? "border-[#00C853] bg-[#00C853] text-black" : "border-[#1E293B] bg-[#131C2E] text-slate-300"}`}>
              {t.k === "live" && <span className={`h-2 w-2 rounded-full ${on ? "bg-black" : "bg-[#EF4444]"} animate-pulse`} />}
              {t.label} ({n})
            </button>
          );
        })}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((m) => <MatchCard key={m.id} m={m} />)}
      </div>
    </section>
  );
}
