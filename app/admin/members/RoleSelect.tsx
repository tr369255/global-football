"use client";

import { useState } from "react";
import { ROLES } from "@/lib/roles";

export default function RoleSelect({ id, value, disabled }: { id: number; value: string; disabled: boolean }) {
  const [role, setRole] = useState(value);
  const [msg, setMsg] = useState("");
  async function change(next: string) {
    const prev = role;
    setRole(next);
    setMsg("Đang lưu...");
    const res = await fetch("/api/admin/users", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, role: next || null }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setRole(prev);
    setMsg(data.message ?? (res.ok ? "Đã lưu" : "Lỗi"));
  }
  return (
    <div>
      <select
        value={role}
        disabled={disabled}
        onChange={(e) => change(e.target.value)}
        className="rounded-lg border border-white/10 bg-[#0f172a] px-2 py-1.5 text-sm disabled:opacity-60"
      >
        <option value="">Thành viên</option>
        {ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      {msg && <div className="mt-1 text-[11px] text-slate-400">{msg}</div>}
    </div>
  );
}
