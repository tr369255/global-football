"use client";

import { useMemo, useState } from "react";

export type DayPoint = { day: string; visits: number; signups: number };
type Mode = "day" | "week" | "month";

export default function ActivityChart({ data }: { data: DayPoint[] }) {
  const [mode, setMode] = useState<Mode>("day");
  const series = useMemo(() => {
    if (mode === "day") return data.slice(-14).map((d) => ({ label: d.day.slice(8, 10) + "/" + d.day.slice(5, 7), visits: d.visits, signups: d.signups }));
    const groups = new Map<string, { label: string; visits: number; signups: number }>();
    data.forEach((d, i) => {
      let key: string, label: string;
      if (mode === "month") { key = d.day.slice(0, 7); label = `T${Number(d.day.slice(5, 7))}/${d.day.slice(2, 4)}`; }
      else { const w = Math.floor((data.length - 1 - i) / 7); key = String(1000 - w); label = w === 0 ? "Tuần này" : `-${w} tuần`; }
      const g = groups.get(key) ?? { label, visits: 0, signups: 0 };
      g.visits += d.visits; g.signups += d.signups;
      groups.set(key, g);
    });
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v).slice(-12);
  }, [data, mode]);
  const max = Math.max(1, ...series.map((s) => s.visits), ...series.map((s) => s.signups));
  const total = series.reduce((s, x) => s + x.visits, 0);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-blue-500" />Lượt truy cập</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-green-400" />Đăng ký mới</span>
          <span>Tổng: <b className="text-white">{total.toLocaleString("vi-VN")}</b></span>
        </div>
        <div className="flex rounded-lg bg-white/5 p-1 text-xs font-semibold">
          {([["day", "Ngày"], ["week", "Tuần"], ["month", "Tháng"]] as const).map(([m, l]) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1 ${mode === m ? "bg-blue-600 text-white" : "text-slate-400"}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="flex h-48 items-end gap-1.5">
        {series.map((s, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${s.label}: ${s.visits} lượt, ${s.signups} đăng ký`}>
            <div className="flex w-full flex-1 items-end justify-center gap-0.5">
              <div className="w-1/2 rounded-t bg-blue-500" style={{ height: `${(s.visits / max) * 100}%`, minHeight: s.visits ? 3 : 0 }} />
              <div className="w-1/3 rounded-t bg-green-400" style={{ height: `${(s.signups / max) * 100}%`, minHeight: s.signups ? 3 : 0 }} />
            </div>
            <span className="text-[10px] text-slate-500">{s.label}</span>
          </div>
        ))}
      </div>
      {total === 0 && <p className="mt-3 text-center text-xs text-slate-500">Chưa có lượt truy cập nào được ghi nhận. Số liệu sẽ tự tăng khi có người vào website.</p>}
    </div>
  );
}
