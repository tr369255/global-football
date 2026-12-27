"use client";

import { useState } from "react";

export default function ResetPoints() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function reset() {
    if (!confirm("Đưa điểm ảo của TẤT CẢ thành viên về 0? Không thể hoàn tác.")) return;
    setBusy(true);
    const res = await fetch("/api/admin/users", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ resetAll: true }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(data.message ?? (res.ok ? "Đã xong" : "Lỗi"));
    if (res.ok) setTimeout(() => location.reload(), 800);
  }
  return (
    <div className="flex items-center gap-2">
      {msg && <span className="text-xs text-slate-400">{msg}</span>}
      <button disabled={busy} onClick={reset} className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm font-bold text-red-300 hover:bg-red-500/25 disabled:opacity-50">Đưa tất cả điểm về 0</button>
    </div>
  );
}
