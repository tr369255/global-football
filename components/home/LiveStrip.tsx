"use client";

import Crest from "@/components/Crest";
import type { PMatch } from "@/lib/predict-data";

export default function LiveStrip({ matches, onPick }: { matches: PMatch[]; onPick: (id: string) => void }) {
  const live = matches.filter((m) => m.status === "live");
  if (!live.length) return null;
  return (
    <div className="border-b border-[#1E293B] bg-[#0B0F19]">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
        {live.map((m) => (
          <button key={m.id} onClick={() => onPick(m.id)} className="shrink-0 rounded-xl border border-[#1E293B] bg-[#131A2A] px-3 py-1.5 text-left active:scale-95">
            <span className="flex items-center gap-1 text-[10px] font-bold text-[#EF4444]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#EF4444]" />LIVE {m.minute}&apos;</span>
            <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-bold tabular-nums">
              <Crest team={m.homeShort} size={14} fallback={m.homeLogo} color={m.homeColor} />{m.homeShort} {m.score[0]} - {m.score[1]} {m.awayShort}<Crest team={m.awayShort} size={14} fallback={m.awayLogo} color={m.awayColor} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
