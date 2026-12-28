"use client";

import { useMemo, useState } from "react";

export type DayPoint = { day: string; visits: number; bets: number };
type Mode = "day" | "week" | "month";

/** Biểu đồ hoạt động: lượt truy cập & lượt đặt dự đoán theo Ngày / Tuần / Tháng. */
export default function ActivityChart({ data }: { data: DayPoint[] }) {
  const [mode, setMode] = useState<Mode>("day");
  const series = useMemo(() => {
    if (mode === "day") return data.slice(-14).map((d) => ({ label: d.day.slice(8, 10) + "/" + d.day.slice(5, 7), visits: d.visits, bets: d.bets }));
    const groups = new Map<string, { label: string; visits: number; bets: number }>();
    data.forEach((d, i) => {
      let key: string, label: string;
      if (mode === "month") { key = d.day.slice(0, 7); label = `T${Number(d.day.slice(5, 7))}/${d.day.slice(2, 4)}`; }
      else { const w = Math.floor((data.length - 1 - i) / 7); key = String(1000 - w); label = w === 0 ? "Tuần này" : `-${w} tuần`; }
      const g = groups.get(key) ?? { label, visits: 0, bets: 0 };
      g.visits += d.visits; g.bets += d.bets;
      groups.set(key, g);
    });
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v).slice(-12);
  }, [data, mode]);
  const max = Math.max(1, ...series.map((s) => s.visits), ...series.map((s) => s.bets));
  const tv = series.reduce((s, x) => s + x.visits, 0);
  const tb = series.reduce((s, x) => s + x.bets, 0);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex gap-5 text-sm text-slate-300">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />Lượt truy cập <b className="text-white">{tv.toLocaleString("vi-VN")}</b></span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />Lượt đặt dự đoán <b className="text-white">{tb.toLocaleString("vi-VN")}</b></span>
        </div>
        <div className="flex rounded-lg bg-white/5 p-1 text-xs font-bold">
          {([["day", "Ngày"], ["week", "Tuần"], ["month", "Tháng"]] as const).map(([m, l]) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1 ${mode === m ? "bg-emerald-500 text-black" : "text-slate-400 hover:text-white"}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="relative flex h-64 items-end gap-2 border-b border-l border-white/10 pl-2">
        {[0.25, 0.5, 0.75, 1].map((f) => <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/5" style={{ bottom: `${f * 100}%` }} />)}
        {series.map((s, i) => (
          <div key={i} className="relative flex h-full flex-1 flex-col items-center justify-end" title={`${s.label}: ${s.visits} lượt truy cập, ${s.bets} lượt dự đoán`}>
            <div className="flex w-full flex-1 items-end justify-center gap-1">
              <div className="w-[38%] rounded-t bg-sky-400" style={{ height: `${(s.visits / max) * 100}%`, minHeight: s.visits ? 3 : 0 }} />
              <div className="w-[38%] rounded-t bg-emerald-400" style={{ height: `${(s.bets / max) * 100}%`, minHeight: s.bets ? 3 : 0 }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2 pl-2">{series.map((s, i) => <span key={i} className="flex-1 text-center text-[11px] text-slate-500">{s.label}</span>)}</div>
      {tv + tb === 0 && <p className="mt-3 text-center text-xs text-slate-500">Chưa có số liệu trong khoảng này. Biểu đồ tự tăng khi có người truy cập và đặt dự đoán.</p>}
    </div>
  );
}
