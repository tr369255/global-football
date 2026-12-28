"use client";

import { useState } from "react";

export default function PasswordReset({ id, username, disabled }: { id: number; username: string; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function resetPassword() {
    if (password.length < 8) {
      setMessage("Mật khẩu ít nhất 8 ký tự.");
      return;
    }
    setBusy(true);
    setMessage("Đang lưu...");
    const res = await fetch("/api/admin/users", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMessage(data.message ?? (res.ok ? "Đã đặt lại mật khẩu." : "Lỗi"));
    if (res.ok) {
      setPassword("");
      setOpen(false);
    }
  }

  if (disabled) return <span className="text-xs text-slate-500">—</span>;

  return (
    <div className="min-w-[150px]">
      {!open ? (
        <button type="button" onClick={() => { setOpen(true); setMessage(""); }} className="rounded-lg border border-amber-400/30 px-2 py-1 text-xs font-bold text-amber-300 hover:bg-amber-400/10">
          Đổi mật khẩu
        </button>
      ) : (
        <div className="flex gap-1">
          <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mật khẩu mới" className="w-32 rounded-lg border border-white/10 bg-[#0f172a] px-2 py-1 text-xs" />
          <button type="button" disabled={busy} onClick={resetPassword} className="rounded-lg bg-amber-500 px-2 py-1 text-xs font-black text-black disabled:opacity-50">Lưu</button>
          <button type="button" disabled={busy} onClick={() => { setOpen(false); setPassword(""); setMessage(""); }} className="text-xs text-slate-400">Hủy</button>
        </div>
      )}
      {message && <div className="mt-1 text-[11px] text-slate-400" title={username}>{message}</div>}
    </div>
  );
}
