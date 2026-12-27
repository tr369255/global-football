"use client";

import { useState } from "react";

export default function PointsAdjust({ username, value, canEdit }: { username: string; value: number; canEdit: boolean }) {
  const [points, setPoints] = useState(value);
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function adjust(sign: 1 | -1) {
    const n = Math.trunc(Number(amount.replace(/[.,\s]/g, "")));
    if (!n || n < 0) { setMsg("Nhập số điểm"); return; }
    setBusy(true);
    setMsg("Đang lưu...");
    const res = await fetch("/api/admin/users", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, amount: sign * n }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) { setPoints(Number(data.points)); setAmount(""); }
    setMsg(data.message ?? (res.ok ? "Đã lưu" : "Lỗi"));
  }

  return (
    <div className="min-w-[210px]">
      <div className="font-semibold text-amber-300">{points.toLocaleString("vi-VN")}</div>
      {canEdit && (
        <div className="mt-1 flex items-center gap-1">
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="numeric"
            placeholder="Số điểm"
            className="w-24 rounded-lg border border-white/10 bg-[#0f172a] px-2 py-1 text-sm"
          />
          <button disabled={busy} onClick={() => adjust(1)} className="rounded-lg bg-green-600 px-2 py-1 text-xs font-bold text-white disabled:opacity-50">+ Cộng</button>
          <button disabled={busy} onClick={() => adjust(-1)} className="rounded-lg bg-red-600/80 px-2 py-1 text-xs font-bold text-white disabled:opacity-50">− Trừ</button>
        </div>
      )}
      {msg && <div className="mt-1 text-[11px] text-slate-400">{msg}</div>}
    </div>
  );
}
