"use client";

import { useMemo, useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { usePredict } from "./PredictProvider";
import { inputCls } from "./MatchManager";
import { FLAGS, LEAGUE_GROUPS, leagueKeyFromName, type LeagueInfo } from "@/lib/predict-data";

function LeagueForm({ initial, onDone }: { initial?: LeagueInfo; onDone: () => void }) {
  const { saveLeague, leagues } = usePredict();
  const [v, setV] = useState({ label: initial?.label ?? "", group: initial?.group ?? "Khác", flag: initial?.flag ?? "⚽", hidden: !!initial?.hidden });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const groups = [...new Set([...LEAGUE_GROUPS, ...leagues.map((l) => l.group)])];

  const submit = async () => {
    const label = v.label.trim();
    if (label.length < 2) return setErr("Nhập tên giải (ít nhất 2 ký tự).");
    const key = initial?.key ?? leagueKeyFromName(label);
    if (!initial && leagues.some((l) => l.key === key || l.label.toLowerCase() === label.toLowerCase())) return setErr("Đã có giải đấu tên này.");
    setBusy(true);
    const e = await saveLeague({ key, label, name: label.toUpperCase(), group: v.group.trim() || "Khác", flag: v.flag || undefined, hidden: v.hidden || undefined });
    setBusy(false);
    if (e) return setErr(e);
    onDone();
  };

  return (
    <div className="rounded-xl border border-[#00C853]/60 bg-[#131C2E] p-4">
      <h3 className="mb-3 text-sm font-black">{initial ? `✏️ Sửa giải ${initial.label}` : "➕ Thêm giải đấu mới"}</h3>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Tên giải<input value={v.label} onChange={(e) => { setV({ ...v, label: e.target.value }); setErr(null); }} className={`${inputCls} w-60`} placeholder="VD: Bóng đá ảo Ngoại hạng" /></label>
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Khu vực / Nhóm (chọn hoặc gõ mới)
          <input list="gf-group-list" value={v.group} onChange={(e) => setV({ ...v, group: e.target.value })} className={`${inputCls} w-56`} />
          <datalist id="gf-group-list">{groups.map((g) => <option key={g} value={g} />)}</datalist>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={!v.hidden} onChange={(e) => setV({ ...v, hidden: !e.target.checked })} className="h-4 w-4 accent-[#00C853]" />Hiện ngoài Trang chủ</label>
      </div>
      <div className="mt-3">
        <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Biểu tượng cờ</p>
        <div className="flex flex-wrap gap-1">
          {FLAGS.map((fl) => <button key={fl} onClick={() => setV({ ...v, flag: fl })} className={`flex h-9 w-9 items-center justify-center rounded-md text-lg ${v.flag === fl ? "bg-[#00C853]/20 ring-2 ring-[#00C853]" : "bg-white/5"}`}>{fl}</button>)}
        </div>
      </div>
      {err && <p className="mt-2 text-xs font-bold text-[#EF4444]">⚠ {err}</p>}
      <div className="mt-3 flex justify-end gap-2">
        <button onClick={onDone} className="flex items-center gap-1 rounded-lg border border-[#1E293B] px-3 py-2 text-xs font-bold text-slate-300"><X size={14} />Hủy</button>
        <button disabled={busy} onClick={submit} className="flex items-center gap-1 rounded-lg bg-[#00C853] px-4 py-2 text-xs font-black text-black disabled:opacity-50"><Save size={14} />{busy ? "Đang lưu..." : initial ? "Lưu" : "Thêm giải"}</button>
      </div>
    </div>
  );
}

/** Quản lý giải đấu: thêm, sửa tên/nhóm/cờ, bật tắt hiển thị, xóa (kèm toàn bộ trận của giải). */
export default function LeagueManager() {
  const { leagues, matches, saveLeague, deleteLeague } = usePredict();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const m of matches) c[m.leagueKey] = (c[m.leagueKey] ?? 0) + 1; return c; }, [matches]);
  const groups = [...new Set([...LEAGUE_GROUPS, ...leagues.map((l) => l.group)])];
  const ql = q.trim().toLowerCase();

  const del = async (l: LeagueInfo) => {
    const n = counts[l.key] ?? 0;
    if (!window.confirm(`Xóa giải "${l.label}"${n ? ` và ${n} trận thuộc giải này` : ""}? Thao tác này không hoàn tác được (trừ khi khôi phục từ file sao lưu).`)) return;
    const e = await deleteLeague(l.key);
    if (e) window.alert(e);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm giải đấu..." className={`${inputCls} w-64`} />
        <span className="text-sm text-slate-400">{leagues.length} giải • {leagues.filter((l) => l.hidden).length} đang ẩn</span>
        <button onClick={() => { setAdding(true); setEditing(null); }} className="ml-auto flex items-center gap-1 rounded-lg bg-[#00C853] px-3 py-2 text-xs font-black text-black"><Plus size={14} />Thêm giải đấu</button>
      </div>
      {adding && <LeagueForm onDone={() => setAdding(false)} />}
      {groups.map((g) => {
        const items = leagues.filter((l) => l.group === g && (!ql || l.label.toLowerCase().includes(ql)));
        if (!items.length) return null;
        return (
          <section key={g}>
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-slate-500">{g}</h3>
            <div className="divide-y divide-[#1E293B] rounded-xl border border-[#1E293B] bg-[#131C2E]">
              {items.map((l) => editing === l.key ? (
                <div key={l.key} className="p-2"><LeagueForm initial={l} onDone={() => setEditing(null)} /></div>
              ) : (
                <div key={l.key} className={`flex flex-wrap items-center gap-3 px-4 py-2.5 ${l.hidden ? "opacity-60" : ""}`}>
                  <span className="text-xl">{l.flag ?? "⚽"}</span>
                  <div className="min-w-0 flex-1"><p className="truncate font-bold">{l.label}</p><p className="text-xs text-slate-500">{counts[l.key] ?? 0} trận{l.hidden ? " • đang ẩn ngoài Trang chủ" : ""}</p></div>
                  <button onClick={async () => { const e = await saveLeague({ ...l, hidden: l.hidden ? undefined : true }); if (e) window.alert(e); }} title={l.hidden ? "Hiện ngoài Trang chủ" : "Ẩn khỏi Trang chủ"} className={`flex h-8 items-center gap-1 rounded-md px-2 text-xs font-bold ${l.hidden ? "border border-[#1E293B] text-slate-400" : "bg-[#00C853]/15 text-[#00C853]"}`}>{l.hidden ? <EyeOff size={14} /> : <Eye size={14} />}{l.hidden ? "Đang ẩn" : "Đang hiện"}</button>
                  <button onClick={() => { setEditing(l.key); setAdding(false); }} title="Sửa giải" className="flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-white/5"><Pencil size={15} /></button>
                  <button onClick={() => del(l)} title="Xóa giải" className="flex h-8 w-8 items-center justify-center rounded-md text-[#EF4444] hover:bg-[#EF4444]/10"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
