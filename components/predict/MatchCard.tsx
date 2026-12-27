"use client";

import { useState } from "react";
import type { PMatch } from "@/lib/predict-data";
import OddButton from "./OddButton";
import Crest from "@/components/Crest";

const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export default function MatchCard({ m }: { m: PMatch }) {
  const [open, setOpen] = useState(false);
  const name = `${m.home} vs ${m.away}`;
  const lock = !!m.locked || m.status === "finished";
  return (
    <div className="relative rounded-xl border border-[#1E293B] bg-[#131C2E] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold tracking-wider text-slate-400">{m.league}</span>
          {m.status === "live" && <span className="rounded bg-[#00C853] px-1.5 py-0.5 font-bold text-black tabular-nums">{m.minute}&apos;</span>}
          {m.status === "upcoming" && <span className="rounded bg-[#1E293B] px-1.5 py-0.5 text-slate-300">{m.kickoff}</span>}
          {m.status === "finished" && <span className="rounded bg-[#1E293B] px-1.5 py-0.5 text-slate-300">FT</span>}
        </div>
        <div className="flex items-center gap-3 text-slate-400 tabular-nums">
          <span>🚩 {m.corners[0]}-{m.corners[1]}</span>
          <span>🟨 {m.yellow[0]}-{m.yellow[1]}</span>
          <button onClick={() => setOpen((o) => !o)} className="rounded border border-[#1E293B] px-2 py-0.5 font-bold text-[#00C853] hover:border-[#00C853]">+{m.extra} kèo</button>
        </div>
      </div>

      <div className="my-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex items-center justify-end gap-2 text-right font-bold"><span className="truncate">{m.home}</span><Crest team={m.homeShort} size={32} fallback={m.homeLogo} /></div>
        <div className="min-w-20 text-center text-3xl font-black tabular-nums">{m.status === "upcoming" ? "vs" : `${m.score[0]} - ${m.score[1]}`}</div>
        <div className="flex items-center gap-2 font-bold"><Crest team={m.awayShort} size={32} fallback={m.awayLogo} /><span className="truncate">{m.away}</span></div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <p className="mb-1 text-[11px] font-bold text-slate-500">1X2</p>
          <div className="flex gap-1">
            <OddButton label="1" disabled={lock} sel={{ matchId: m.id, match: name, market: "Kèo 1X2", pick: `${m.home} Thắng`, odd: m.odds.home }} />
            <OddButton label="X" disabled={lock} sel={{ matchId: m.id, match: name, market: "Kèo 1X2", pick: "Hòa", odd: m.odds.draw }} />
            <OddButton label="2" disabled={lock} sel={{ matchId: m.id, match: name, market: "Kèo 1X2", pick: `${m.away} Thắng`, odd: m.odds.away }} />
          </div>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-bold text-slate-500">CHẤP (HDP)</p>
          <div className="flex gap-1">
            <OddButton label={sgn(m.hdp.line)} disabled={lock} sel={{ matchId: m.id, match: name, market: "Kèo chấp", pick: `${m.home} ${sgn(m.hdp.line)}`, odd: m.hdp.home }} />
            <OddButton label={sgn(-m.hdp.line)} disabled={lock} sel={{ matchId: m.id, match: name, market: "Kèo chấp", pick: `${m.away} ${sgn(-m.hdp.line)}`, odd: m.hdp.away }} />
          </div>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-bold text-slate-500">TÀI/XỈU (O/U)</p>
          <div className="flex gap-1">
            <OddButton label={`Tài ${m.ou.line}`} disabled={lock} sel={{ matchId: m.id, match: name, market: "Tài/Xỉu", pick: `Tài ${m.ou.line}`, odd: m.ou.over }} />
            <OddButton label={`Xỉu ${m.ou.line}`} disabled={lock} sel={{ matchId: m.id, match: name, market: "Tài/Xỉu", pick: `Xỉu ${m.ou.line}`, odd: m.ou.under }} />
          </div>
        </div>
      </div>

      {open && (
        <div className="mt-3 rounded-lg border border-dashed border-[#1E293B] p-3 text-center text-xs text-slate-400">
          {m.extra} kèo phụ (phạt góc, thẻ phạt, tỷ số chính xác…) sẽ hiện khi kết nối nguồn dữ liệu thật.
        </div>
      )}

      {m.locked && (
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-[#0B111E]/75 backdrop-blur-[2px]">
          <span className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-2 text-sm font-bold text-[#F59E0B]">🔒 Đang khóa kèo ({m.locked})</span>
        </div>
      )}
    </div>
  );
}
