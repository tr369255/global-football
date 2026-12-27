"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

export default function AdminLoginForm({ next, denied }: { next: string; denied: boolean }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(denied ? "Tài khoản hiện tại không có quyền quản trị. Vui lòng đăng nhập bằng tài khoản Admin." : null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: username.trim(), password }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setBusy(false); setErr(j.message ?? "Đăng nhập không thành công."); return; }
    if (!j.user?.staffRole) {
      // Tài khoản thường không được vào khu quản trị: đăng xuất ngay.
      await fetch("/api/auth/logout", { method: "POST" });
      setBusy(false); setErr("Tài khoản này không có quyền quản trị."); return;
    }
    window.location.href = next;
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b1120] px-4 text-slate-100">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#111a2e] p-6 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 font-black">G</div>
          <div><p className="font-black">GLOBAL FOOTBALL</p><p className="flex items-center gap-1 text-xs text-slate-400"><ShieldCheck size={12} />Khu vực quản trị</p></div>
        </div>
        <label className="block text-xs font-bold text-slate-400">Tên đăng nhập
          <input autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-white/10 bg-[#0b1120] px-3 text-base text-white outline-none focus:border-blue-500" />
        </label>
        <label className="mt-3 block text-xs font-bold text-slate-400">Mật khẩu
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-white/10 bg-[#0b1120] px-3 text-base text-white outline-none focus:border-blue-500" />
        </label>
        {err && <p className="mt-3 text-sm font-semibold text-[#EF4444]">{err}</p>}
        <button disabled={busy || !username || !password} className="mt-5 h-11 w-full rounded-lg bg-blue-600 font-black disabled:opacity-50">{busy ? "Đang đăng nhập..." : "Đăng nhập quản trị"}</button>
      </form>
    </main>
  );
}
