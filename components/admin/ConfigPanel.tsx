"use client";

import { useEffect, useState } from "react";
import { adminAction, useToast } from "./live";

/** Cấu hình nhận dự đoán (điểm ảo): bật/tắt nhận vé, điểm tối đa mỗi vé. */
export default function ConfigPanel({ canEdit }: { canEdit: boolean }) {
  const [cfg, setCfg] = useState<{ maxStake: number; open: boolean } | null>(null);
  const toast = useToast();
  useEffect(() => { fetch("/api/predict", { cache: "no-store" }).then((r) => r.json()).then((d) => setCfg(d.config)).catch(() => {}); }, []);
  if (!cfg) return <p className="text-sm text-slate-400">Đang tải…</p>;
  return (
    <div className="flex flex-wrap items-end gap-6">
      <label className="flex flex-col gap-1 text-sm text-slate-400">Điểm tối đa mỗi vé
        <input type="number" disabled={!canEdit} value={cfg.maxStake} onChange={(e) => setCfg({ ...cfg, maxStake: Number(e.target.value) })} className="h-10 w-48 rounded-lg border border-white/10 bg-[#0a1020] px-3 tabular-nums text-white outline-none focus:border-sky-400" />
      </label>
      <div className="flex items-center gap-3 text-sm">
        <span className="text-slate-400">Nhận vé dự đoán</span>
        <button disabled={!canEdit} onClick={() => setCfg({ ...cfg, open: !cfg.open })} className={`relative h-6 w-11 rounded-full transition ${cfg.open ? "bg-emerald-500" : "bg-slate-600"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${cfg.open ? "left-[22px]" : "left-0.5"}`} />
        </button>
        <b className={cfg.open ? "text-emerald-300" : "text-slate-400"}>{cfg.open ? "BẬT" : "TẮT"}</b>
      </div>
      {canEdit ? (
        <button onClick={async () => { const r = await adminAction({ action: "config", config: cfg }); toast.show(r.ok ? "Đã lưu cấu hình" : r.error ?? "Lỗi", !r.ok); }} className="h-10 rounded-lg bg-emerald-500 px-4 text-sm font-black text-black">Lưu cấu hình</button>
      ) : <span className="text-xs text-slate-500">Chỉ Super Admin / Admin được sửa.</span>}
      {toast.el}
    </div>
  );
}
