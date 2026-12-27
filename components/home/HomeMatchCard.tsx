"use client";

import { useState } from "react";
import { ChevronDown, Lock } from "lucide-react";
import Crest from "@/components/Crest";
import { usePredict } from "@/components/predict/PredictProvider";
import { dayInfo, matchDay, extraMarkets, odd, type PMatch } from "@/lib/predict-data";

const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);

function Odd({ m, market, pick, label, value, disabled }: { m: PMatch; market: string; pick: string; label: string; value: number; disabled: boolean }) {
  const { selections, select } = usePredict();
  const key = `${m.id}|${market}|${pick}`;
  const on = selections.some((s) => s.key === key);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => select({ matchId: m.id, match: `${m.home} vs ${m.away}`, market, pick, odd: value, key })}
      className={`flex h-11 min-w-0 flex-1 items-center justify-between gap-1 rounded-lg border px-2.5 text-sm tabular-nums transition active:scale-95 disabled:opacity-40 ${on ? "border-[#10B981] bg-[#10B981] text-black" : "border-[#1E293B] bg-[#0B0F19] text-slate-200"}`}
    >
      <span className={`truncate text-xs ${on ? "text-black/70" : "text-slate-400"}`}>{label}</span>
      <b>{odd(value)}</b>
    </button>
  );
}

export default function HomeMatchCard({ m }: { m: PMatch }) {
  const [open, setOpen] = useState(false);
  const lock = !!m.locked || m.status === "finished";
  const day = dayInfo(matchDay(m));
  const row = (title: string, children: React.ReactNode) => (
    <div className="grid grid-cols-[76px_1fr] items-center gap-2"><span className="text-xs font-semibold text-slate-400">{title}</span><div className="flex gap-1.5">{children}</div></div>
  );
  return (
    <article id={`match-${m.id}`} className="relative scroll-mt-32 rounded-2xl border border-[#1E293B] bg-[#131A2A] p-3.5">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="truncate tracking-wider text-slate-400">{m.league}</span>
        {m.status === "live" && <span className="flex items-center gap-1 rounded-md bg-[#EF4444]/15 px-2 py-0.5 text-[#EF4444]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#EF4444]" />LIVE <span className="animate-pulse tabular-nums">{m.minute}&apos;</span></span>}
        {m.status === "upcoming" && <span className="rounded-md bg-[#1E293B] px-2 py-0.5 text-slate-300">{day.label} {day.date}{m.kickoff ? ` • ${m.kickoff}` : ""}</span>}
        {m.status === "finished" && <span className="rounded-md bg-[#1E293B] px-2 py-0.5 text-slate-300">Kết thúc</span>}
      </div>

      <div className="my-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex min-w-0 items-center justify-end gap-2 text-right"><b className="truncate text-[15px]">{m.home}</b><Crest team={m.homeShort} size={30} fallback={m.homeLogo} color={m.homeColor} /></div>
        <div className={`min-w-[76px] text-center font-black tabular-nums ${m.status === "upcoming" ? "text-xl text-slate-200" : "text-2xl"}`}>{m.status === "upcoming" ? m.kickoff : `${m.score[0]} - ${m.score[1]}`}</div>
        <div className="flex min-w-0 items-center gap-2"><Crest team={m.awayShort} size={30} fallback={m.awayLogo} color={m.awayColor} /><b className="truncate text-[15px]">{m.away}</b></div>
      </div>

      <div className="space-y-1.5">
        {row("1X2", <>
          <Odd m={m} disabled={lock} market="Kèo 1X2" pick={`${m.home} thắng`} label="1" value={m.odds.home} />
          <Odd m={m} disabled={lock} market="Kèo 1X2" pick="Hòa" label="X" value={m.odds.draw} />
          <Odd m={m} disabled={lock} market="Kèo 1X2" pick={`${m.away} thắng`} label="2" value={m.odds.away} />
        </>)}
        {row("Châu Á (HDP)", <>
          <Odd m={m} disabled={lock} market="Kèo Châu Á" pick={`${m.home} ${sgn(m.hdp.line)}`} label={`${m.homeShort} ${sgn(m.hdp.line)}`} value={m.hdp.home} />
          <Odd m={m} disabled={lock} market="Kèo Châu Á" pick={`${m.away} ${sgn(-m.hdp.line)}`} label={`${m.awayShort} ${sgn(-m.hdp.line)}`} value={m.hdp.away} />
        </>)}
        {row("Tài/Xỉu (O/U)", <>
          <Odd m={m} disabled={lock} market="Tài/Xỉu" pick={`Tài ${m.ou.line}`} label={`Tài ${m.ou.line}`} value={m.ou.over} />
          <Odd m={m} disabled={lock} market="Tài/Xỉu" pick={`Xỉu ${m.ou.line}`} label={`Xỉu ${m.ou.line}`} value={m.ou.under} />
        </>)}
      </div>

      <button onClick={() => setOpen((o) => !o)} className="mt-2.5 flex h-10 w-full items-center justify-center gap-1 rounded-lg border border-[#1E293B] text-xs font-bold text-slate-300 active:bg-white/5">
        {open ? "Thu gọn" : `+${m.extra} kèo phụ`} <ChevronDown size={14} className={open ? "rotate-180" : ""} />
      </button>
      {open && (
        <div className="mt-2.5 space-y-2.5 border-t border-[#1E293B] pt-2.5">
          {extraMarkets(m).map((g) => (
            <div key={g.market}>
              <p className="mb-1 text-xs font-semibold text-slate-400">{g.market}</p>
              <div className={g.picks.length > 3 ? "grid grid-cols-4 gap-1.5" : "flex gap-1.5"}>
                {g.picks.map((p) => <Odd key={p.label} m={m} disabled={lock} market={g.market} pick={p.label} label={p.label} value={p.odd} />)}
              </div>
            </div>
          ))}
        </div>
      )}

      {m.locked && (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-[#0B0F19]/75 backdrop-blur-[2px]">
          <span className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-bold text-amber-400"><Lock size={15} />Đang khóa kèo ({m.locked})</span>
        </div>
      )}
    </article>
  );
}
