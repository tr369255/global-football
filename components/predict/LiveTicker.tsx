"use client";

import { usePredict } from "./PredictProvider";
import OddButton from "./OddButton";
import Crest from "@/components/Crest";

export default function LiveTicker() {
  const { publicMatches: matches } = usePredict();
  const live = matches.filter((m) => m.status === "live");
  return (
    <div className="border-b border-[#1E293B] bg-[#0E1626]">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-2">
        {live.map((m) => (
          <div key={m.id} className="relative w-56 shrink-0 rounded-lg border border-[#1E293B] bg-[#131C2E] p-2">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-bold text-[#00C853]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#EF4444]" />{m.minute}&apos;</span>
              <span className="font-bold tabular-nums"><Crest team={m.homeShort} size={16} fallback={m.homeLogo} /> {m.homeShort} {m.score[0]} - {m.score[1]} {m.awayShort} <Crest team={m.awayShort} size={16} fallback={m.awayLogo} /></span>
            </div>
            <div className="flex gap-1">
              <OddButton compact label="1" disabled={!!m.locked} sel={{ matchId: m.id, match: `${m.home} vs ${m.away}`, market: "1X2", pick: `${m.home} Thắng`, odd: m.odds.home }} />
              <OddButton compact label="X" disabled={!!m.locked} sel={{ matchId: m.id, match: `${m.home} vs ${m.away}`, market: "1X2", pick: "Hòa", odd: m.odds.draw }} />
              <OddButton compact label="2" disabled={!!m.locked} sel={{ matchId: m.id, match: `${m.home} vs ${m.away}`, market: "1X2", pick: `${m.away} Thắng`, odd: m.odds.away }} />
            </div>
            {m.locked && <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-[#0B111E]/70 text-[11px] font-bold text-[#F59E0B]">🔒 {m.locked}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
