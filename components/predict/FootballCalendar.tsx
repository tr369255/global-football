"use client";

import { useState } from "react";
import { usePredict } from "./PredictProvider";
import OddButton from "./OddButton";
import { CALENDAR_DAYS, extraCount, matchDay } from "@/lib/predict-data";
import Crest from "@/components/Crest";

export default function FootballCalendar() {
  const { publicMatches: matches } = usePredict();
  const [day, setDay] = useState(0);
  const [bells, setBells] = useState<Record<string, boolean>>({});
  const list = matches.filter((m) => m.status === "upcoming" && matchDay(m) === day).sort((a, b) => (a.kickoff ?? "").localeCompare(b.kickoff ?? ""));
  return (
    <section id="fixtures" className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm font-bold tracking-widest text-[#00C853]">FOOTBALL CALENDAR</p>
      <h2 className="mb-5 mt-1 text-3xl font-black">LỊCH THI ĐẤU</h2>
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {CALENDAR_DAYS.map((d) => (
          <button key={d.day} onClick={() => setDay(d.day)} className={`whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-bold ${day === d.day ? "border-[#00C853] bg-[#00C853] text-black" : "border-[#1E293B] bg-[#131C2E] text-slate-300"}`}>
            {d.label} ({d.date})
          </button>
        ))}
      </div>
      <div className="divide-y divide-[#1E293B] rounded-xl border border-[#1E293B] bg-[#131C2E]">
        {list.length === 0 && <p className="p-6 text-center text-sm text-slate-400">Chưa có trận nào.</p>}
        {list.map((m) => {
          const name = `${m.home} vs ${m.away}`;
          return (
            <div key={m.id} className="grid grid-cols-[60px_1fr_220px_auto] items-center gap-3 px-4 py-3">
              <span className="font-bold tabular-nums text-[#00C853]">{m.kickoff}</span>
              <div className="min-w-0 text-sm">
                <p className="text-[11px] font-bold text-slate-500">{m.league}</p>
                <p className="truncate font-bold"><Crest team={m.homeShort} size={18} fallback={m.homeLogo} /> {m.home} <span className="text-slate-500">vs</span> <Crest team={m.awayShort} size={18} fallback={m.awayLogo} /> {m.away}</p>
              </div>
              <div className="flex gap-1">
                <OddButton label="1" sel={{ matchId: m.id, match: name, market: "Kèo 1X2", pick: `${m.home} Thắng`, odd: m.odds.home }} />
                <OddButton label="X" sel={{ matchId: m.id, match: name, market: "Kèo 1X2", pick: "Hòa", odd: m.odds.draw }} />
                <OddButton label="2" sel={{ matchId: m.id, match: name, market: "Kèo 1X2", pick: `${m.away} Thắng`, odd: m.odds.away }} />
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setBells((b) => ({ ...b, [m.id]: !b[m.id] }))} title="Nhắc lịch" className={`rounded-md border px-2 py-1 ${bells[m.id] ? "border-[#F59E0B] text-[#F59E0B]" : "border-[#1E293B] text-slate-400"}`}>🔔</button>
                <span className="text-xs font-bold text-slate-400">+{extraCount(m)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
