"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ChangePassword() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    if (newPassword.length < 8) {
      setMessage("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setBusy(true);
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.replace("/login");
      router.refresh();
      return;
    }
    setMessage(data.message ?? (res.ok ? "Đã đổi mật khẩu." : "Không thể đổi mật khẩu."));
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm text-slate-300">Mật khẩu hiện tại
        <input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#0b1120] px-3 outline-none focus:border-green-500" required />
      </label>
      <div />
      <label className="text-sm text-slate-300">Mật khẩu mới
        <input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#0b1120] px-3 outline-none focus:border-green-500" required />
      </label>
      <label className="text-sm text-slate-300">Xác nhận mật khẩu mới
        <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#0b1120] px-3 outline-none focus:border-green-500" required />
      </label>
      <div className="sm:col-span-2 flex items-center gap-3">
        <button type="submit" disabled={busy || !currentPassword || !newPassword || !confirmPassword} className="h-10 rounded-lg bg-green-500 px-4 text-sm font-black text-black disabled:opacity-50">
          {busy ? "Đang lưu..." : "Đổi mật khẩu"}
        </button>
        {message && <span className="text-sm text-slate-300">{message}</span>}
      </div>
    </form>
  );
}
