"use client";

import { useState } from "react";
import { usePredict } from "./PredictProvider";
import { fmt, odd } from "@/lib/predict-data";

export default function BetSlip() {
  const { selection, clear, points, place, user } = usePredict();
  const [stake, setStake] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const n = Number(stake.replace(/[^\d]/g, "")) || 0;

  if (!selection) {
    return msg?.ok ? (
      <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[#00C853] bg-[#131C2E] px-5 py-3 text-sm font-bold text-[#00C853] shadow-2xl">
        {msg.text} <button className="ml-3 text-slate-400" onClick={() => setMsg(null)}>✕</button>
      </div>
    ) : null;
  }

  if (!user) {
    return (
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#00C853]/40 bg-[#131C2E]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 text-sm">
          <span className="font-bold">Đăng nhập để tham gia dự đoán</span>
          <div className="flex items-center gap-2">
            <a href="/login" className="rounded-md bg-[#00C853] px-4 py-2 font-bold text-black">Đăng nhập</a>
            <button onClick={clear} className="rounded-md border border-[#1E293B] px-2 py-1 text-slate-400 hover:text-white">✕</button>
          </div>
        </div>
      </div>
    );
  }

  async function submit() {
    const r = await place(n);
    if (r.ok) {
      setStake("");
      setMsg({ ok: true, text: `Dự đoán thành công! Mã phiếu ${r.code}` });
    } else setMsg({ ok: false, text: r.error });
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#00C853]/40 bg-[#131C2E] shadow-[0_-10px_30px_rgba(0,0,0,.5)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[#00C853]">PHIẾU DỰ ĐOÁN (1)</p>
          <p className="truncate text-sm font-bold">{selection.pick} • {selection.market} @ <span className="tabular-nums">{odd(selection.odd)}</span></p>
          <p className="truncate text-xs text-slate-400">{selection.match}</p>
        </div>
        <button onClick={clear} className="rounded-md border border-[#1E293B] px-2 py-1 text-slate-400 hover:text-white">✕</button>
        <div className="flex items-center gap-2">
          <input
            inputMode="numeric"
            value={stake ? fmt(n) : ""}
            onChange={(e) => setStake(e.target.value)}
            placeholder="Số điểm"
            className="w-36 rounded-md border border-[#1E293B] bg-[#0B111E] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#00C853]"
          />
          {[100_000, 500_000].map((v) => (
            <button key={v} onClick={() => setStake(String(v))} className="rounded-md border border-[#1E293B] px-2 py-2 text-xs font-bold text-slate-300 hover:border-[#00C853]">{v / 1000}K</button>
          ))}
          <button onClick={() => setStake(String(points))} className="rounded-md border border-[#1E293B] px-2 py-2 text-xs font-bold text-slate-300 hover:border-[#00C853]">All-in</button>
        </div>
        <div className="text-sm">
          <p className="text-xs text-slate-400">Điểm thắng dự kiến</p>
          <p className="font-black tabular-nums text-[#00C853]">{fmt(Math.round(n * selection.odd))}</p>
        </div>
        {!user && <a href="/login" className="text-xs font-bold text-[#F59E0B] underline">Đăng nhập để dự đoán</a>}
        <button onClick={submit} className="rounded-lg bg-[#00C853] px-5 py-3 text-sm font-black text-black hover:brightness-110">DỰ ĐOÁN NGAY</button>
        {msg && !msg.ok && <p className="w-full text-xs font-bold text-[#EF4444]">{msg.text}</p>}
      </div>
    </div>
  );
}
