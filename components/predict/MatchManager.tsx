"use client";

import { useMemo, useState } from "react";
import { Lock, LockOpen, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { usePredict } from "./PredictProvider";
import LeagueSidebar, { filterMatches, type LeagueFilterState } from "./LeagueSidebar";
import { defaultLine, defaultMarkets, getMarkets, leagueKeyFromName, matchDay, vnIso, type LeagueInfo, type Market, type PMatch } from "@/lib/predict-data";

export const inputCls = "rounded-md border border-[#1E293B] bg-[#0B111E] px-2 py-1.5 text-sm tabular-nums text-white outline-none focus:border-[#00C853]";
const STATUS_LABEL: Record<PMatch["status"], string> = { live: "Đang đá", upcoming: "Sắp đá", finished: "Kết thúc" };
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function NumField({ label, value, onChange, step = 0.01, w = "w-16" }: { label: string; value: number | undefined; onChange: (n: number) => void; step?: number; w?: string }) {
  return (
    <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">
      {label}
      <input type="number" step={step} value={value ?? ""} onChange={(e) => onChange(Number(e.target.value))} className={`${inputCls} ${w} px-1.5 py-1 text-xs`} />
    </label>
  );
}
function TextField({ label, value, onChange, w = "w-40", list, placeholder }: { label: string; value: string; onChange: (s: string) => void; w?: string; list?: string; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">
      {label}
      <input list={list} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${inputCls} ${w}`} />
    </label>
  );
}

/** Tìm giải theo tên Admin gõ: trùng giải có sẵn thì dùng mã giải đó, nếu không tạo giải mới. */
function resolveLeague(name: string, leagues: LeagueInfo[]) {
  const t = name.trim();
  const hit = leagues.find((l) => l.label.toLowerCase() === t.toLowerCase() || l.name.toLowerCase() === t.toLowerCase());
  return hit ? { leagueKey: hit.key, league: hit.name } : { leagueKey: leagueKeyFromName(t), league: t.toUpperCase() };
}
const leagueLabelOf = (m: PMatch, leagues: LeagueInfo[]) => leagues.find((l) => l.key === m.leagueKey)?.label ?? m.league;
const short = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 3).toUpperCase();

function emptyMatch(leagueName = ""): PMatch & { _leagueName: string } {
  const m: PMatch = {
    id: uid("c"), league: "", leagueKey: "", home: "", away: "", homeShort: "", awayShort: "", homeLogo: "", awayLogo: "",
    status: "upcoming", kind: "normal", date: vnIso(0), day: 0, kickoff: "19:00", score: [0, 0], corners: [0, 0], yellow: [0, 0],
    odds: { home: 2.1, draw: 3.3, away: 3.2 }, hdp: { line: -0.25, home: 1.9, away: 1.9 }, ou: { line: 2.5, over: 1.9, under: 1.9 }, extra: 24,
  };
  return { ...m, _leagueName: leagueName };
}

/* ---------------- Kèo phụ ---------------- */
function MarketsEditor({ value, onChange }: { value: Market[]; onChange: (v: Market[]) => void }) {
  const setG = (i: number, g: Market) => onChange(value.map((x, j) => (j === i ? g : x)));
  return (
    <div className="space-y-3">
      {value.map((g, gi) => (
        <div key={g.id} className={`rounded-lg border p-3 ${g.locked ? "border-amber-500/40 bg-amber-500/5" : "border-[#1E293B]"}`}>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <input value={g.name} onChange={(e) => setG(gi, { ...g, name: e.target.value })} className={`${inputCls} w-56 py-1 text-xs font-bold`} aria-label="Tên loại kèo" />
            <button onClick={() => setG(gi, { ...g, locked: !g.locked })} title={g.locked ? "Mở khóa loại kèo" : "Khóa loại kèo"} className={`flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-bold ${g.locked ? "bg-amber-500 text-black" : "border border-[#1E293B] text-slate-300"}`}>{g.locked ? <Lock size={12} /> : <LockOpen size={12} />}{g.locked ? "Đang khóa" : "Khóa"}</button>
            <button onClick={() => setG(gi, { ...g, picks: [...g.picks, { id: uid("p"), label: "Lựa chọn mới", odd: 2 }] })} className="flex h-7 items-center gap-1 rounded-md border border-[#1E293B] px-2 text-[11px] font-bold text-slate-300"><Plus size={12} />Thêm lựa chọn</button>
            <button onClick={() => { if (window.confirm(`Xóa loại kèo "${g.name}"?`)) onChange(value.filter((_, j) => j !== gi)); }} className="ml-auto flex h-7 items-center gap-1 rounded-md border border-[#EF4444]/50 px-2 text-[11px] font-bold text-[#EF4444]"><Trash2 size={12} />Xóa loại kèo</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {g.picks.map((p, pi) => {
              const setP = (np: typeof p) => setG(gi, { ...g, picks: g.picks.map((x, j) => (j === pi ? np : x)) });
              return (
                <div key={p.id} className={`flex items-center gap-1 rounded-md border p-1 ${p.locked ? "border-amber-500/50" : "border-[#1E293B]"}`}>
                  <input value={p.label} onChange={(e) => setP({ ...p, label: e.target.value })} className={`${inputCls} w-20 px-1 py-0.5 text-xs`} aria-label="Lựa chọn" />
                  <input type="number" step="0.01" value={p.odd} onChange={(e) => setP({ ...p, odd: Number(e.target.value) })} className={`${inputCls} w-16 px-1 py-0.5 text-xs`} aria-label="Tỷ lệ" />
                  <button onClick={() => setP({ ...p, locked: !p.locked })} title={p.locked ? "Mở khóa" : "Khóa"} className={p.locked ? "text-amber-400" : "text-slate-500 hover:text-white"}>{p.locked ? <Lock size={14} /> : <LockOpen size={14} />}</button>
                  <button onClick={() => setG(gi, { ...g, picks: g.picks.filter((_, j) => j !== pi) })} title="Xóa lựa chọn" className="text-slate-500 hover:text-[#EF4444]"><X size={14} /></button>
                </div>
              );
            })}
            {!g.picks.length && <span className="text-xs text-slate-500">Chưa có lựa chọn.</span>}
          </div>
        </div>
      ))}
      <button onClick={() => onChange([...value, { id: uid("g"), name: "Kèo mới", picks: [{ id: uid("p"), label: "Có", odd: 1.9 }, { id: uid("p"), label: "Không", odd: 1.9 }] }])} className="flex items-center gap-1 rounded-lg border border-dashed border-[#00C853]/60 px-3 py-2 text-xs font-bold text-[#00C853]"><Plus size={14} />Thêm loại kèo phụ</button>
    </div>
  );
}

/* ---------------- Bảng sửa / thêm trận ---------------- */
function MatchModal({ initial, isNew, onClose }: { initial: PMatch & { _leagueName?: string }; isNew: boolean; onClose: () => void }) {
  const { saveMatch, leagues } = usePredict();
  const [v, setV] = useState<PMatch>(() => ({ ...initial, markets: initial.markets ?? (isNew ? undefined : getMarkets(initial)) }));
  const [leagueName, setLeagueName] = useState(initial._leagueName ?? (isNew ? "" : leagueLabelOf(initial, leagues)));
  const [tab, setTab] = useState<"info" | "markets">("info");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<PMatch>) => { setV({ ...v, ...p }); setErr(null); };
  const virtual = v.kind === "virtual";
  const maxMin = virtual ? 20 : 90;

  const save = async () => {
    if (!leagueName.trim() || !v.home.trim() || !v.away.trim()) return setErr("Nhập đủ giải đấu, đội nhà và đội khách.");
    if (![v.odds.home, v.odds.draw, v.odds.away, v.hdp.home, v.hdp.away, v.ou.over, v.ou.under].every((x) => x > 1)) return setErr("Mọi tỷ lệ kèo chính phải lớn hơn 1.");
    const m: PMatch = {
      ...v,
      ...resolveLeague(leagueName, leagues),
      home: v.home.trim(), away: v.away.trim(),
      homeShort: isNew || !v.homeShort ? short(v.home) : v.homeShort, awayShort: isNew || !v.awayShort ? short(v.away) : v.awayShort,
      homeLogo: isNew || !v.homeLogo ? short(v.home) : v.homeLogo, awayLogo: isNew || !v.awayLogo ? short(v.away) : v.awayLogo,
      hdp: isNew && v.hdp.line === -0.25 ? { ...v.hdp, line: defaultLine(v.odds.home, v.odds.away) } : v.hdp,
      day: v.status === "upcoming" ? Math.max(0, matchDay({ date: v.date, day: v.day })) : undefined,
      date: v.status === "upcoming" ? v.date ?? vnIso(matchDay(v)) : undefined,
      minute: v.status === "live" ? Math.min(maxMin + 10, v.minute ?? 1) : undefined,
      score: v.status === "upcoming" && isNew ? [0, 0] : v.score,
    };
    setBusy(true);
    const e = await saveMatch(m);
    setBusy(false);
    if (e) return setErr(e);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/60 p-3 sm:p-8" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-2xl border border-[#1E293B] bg-[#131C2E] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-black">{isNew ? "➕ Thêm trận đấu mới" : `✏️ Sửa trận ${initial.home} vs ${initial.away}`}</h3>
          <button onClick={onClose} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5"><X size={18} /></button>
        </div>
        <div className="mb-4 flex gap-1 rounded-lg bg-[#0B111E] p-1 text-sm font-bold">
          <button onClick={() => setTab("info")} className={`flex-1 rounded-md py-1.5 ${tab === "info" ? "bg-[#00C853] text-black" : "text-slate-300"}`}>Thông tin & kèo chính</button>
          <button onClick={() => { if (!v.markets) set({ markets: defaultMarkets(v) }); setTab("markets"); }} className={`flex-1 rounded-md py-1.5 ${tab === "markets" ? "bg-[#00C853] text-black" : "text-slate-300"}`}>Kèo phụ ({(v.markets ?? defaultMarkets(v)).reduce((s, g) => s + g.picks.length, 0)})</button>
        </div>

        {tab === "info" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-2">
              <TextField label="Giải đấu (chọn hoặc gõ tên mới)" value={leagueName} onChange={setLeagueName} list="gf-league-list" w="w-60" placeholder="VD: Ngoại hạng Anh" />
              <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Loại trận
                <select value={v.kind ?? "normal"} onChange={(e) => set({ kind: e.target.value as PMatch["kind"] })} className={inputCls}>
                  <option value="normal">Trận thường 90 phút</option><option value="virtual">Trận bóng ảo 20 phút</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Trạng thái
                <select value={v.status} onChange={(e) => set({ status: e.target.value as PMatch["status"], minute: e.target.value === "live" ? v.minute ?? 1 : v.minute })} className={inputCls}>
                  <option value="upcoming">Sắp đá</option><option value="live">Đang đá (LIVE)</option><option value="finished">Kết thúc</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <TextField label="Đội nhà" value={v.home} onChange={(s) => set({ home: s })} />
              <NumField label="Bàn" value={v.score[0]} step={1} w="w-14" onChange={(n) => set({ score: [Math.max(0, Math.round(n)), v.score[1]] })} />
              <span className="pb-2 font-black text-slate-500">–</span>
              <NumField label="Bàn" value={v.score[1]} step={1} w="w-14" onChange={(n) => set({ score: [v.score[0], Math.max(0, Math.round(n))] })} />
              <TextField label="Đội khách" value={v.away} onChange={(s) => set({ away: s })} />
              {v.status === "live" && <NumField label={`Phút (/${maxMin})`} value={v.minute} step={1} w="w-16" onChange={(n) => set({ minute: Math.max(0, Math.round(n)) })} />}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Ngày đá
                <input type="date" value={v.date ?? vnIso(matchDay(v))} onChange={(e) => e.target.value && set({ date: e.target.value })} className={inputCls} />
              </label>
              <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Giờ đá<input type="time" value={v.kickoff ?? ""} onChange={(e) => set({ kickoff: e.target.value })} className={inputCls} /></label>
            </div>
            <div className="rounded-lg border border-[#1E293B] p-3">
              <p className="mb-2 text-xs font-bold text-slate-400">KÈO CHÍNH</p>
              <div className="flex flex-wrap items-end gap-2">
                <NumField label="1" value={v.odds.home} onChange={(n) => set({ odds: { ...v.odds, home: n } })} />
                <NumField label="X" value={v.odds.draw} onChange={(n) => set({ odds: { ...v.odds, draw: n } })} />
                <NumField label="2" value={v.odds.away} onChange={(n) => set({ odds: { ...v.odds, away: n } })} />
                <span className="mx-1 h-8 w-px bg-[#1E293B]" />
                <NumField label="Chấp" value={v.hdp.line} step={0.25} onChange={(n) => set({ hdp: { ...v.hdp, line: n } })} />
                <NumField label="Nhà" value={v.hdp.home} onChange={(n) => set({ hdp: { ...v.hdp, home: n } })} />
                <NumField label="Khách" value={v.hdp.away} onChange={(n) => set({ hdp: { ...v.hdp, away: n } })} />
                <span className="mx-1 h-8 w-px bg-[#1E293B]" />
                <NumField label="T/X" value={v.ou.line} step={0.25} onChange={(n) => set({ ou: { ...v.ou, line: n } })} />
                <NumField label="Tài" value={v.ou.over} onChange={(n) => set({ ou: { ...v.ou, over: n } })} />
                <NumField label="Xỉu" value={v.ou.under} onChange={(n) => set({ ou: { ...v.ou, under: n } })} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {([["x12", "1X2"], ["hdp", "Châu Á"], ["ou", "Tài/Xỉu"]] as const).map(([k, l]) => {
                  const on = !!v.mainLocks?.[k];
                  return <button key={k} onClick={() => set({ mainLocks: { ...v.mainLocks, [k]: !on } })} className={`flex items-center gap-1 rounded-md px-2 py-1 font-bold ${on ? "bg-amber-500 text-black" : "border border-[#1E293B] text-slate-300"}`}>{on ? <Lock size={12} /> : <LockOpen size={12} />}{on ? `Đang khóa ${l}` : `Khóa ${l}`}</button>;
                })}
                <button onClick={() => set({ locked: v.locked ? undefined : "Khóa khẩn cấp" })} className={`flex items-center gap-1 rounded-md px-2 py-1 font-bold ${v.locked ? "bg-[#EF4444] text-white" : "border border-[#EF4444]/50 text-[#EF4444]"}`}><Lock size={12} />{v.locked ? "Đang khóa cả trận" : "Khóa cả trận"}</button>
              </div>
            </div>
          </div>
        ) : (
          <MarketsEditor value={v.markets ?? defaultMarkets(v)} onChange={(markets) => set({ markets })} />
        )}

        {err && <p className="mt-3 text-sm font-bold text-[#EF4444]">⚠ {err}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-[#1E293B] px-4 py-2 text-sm font-bold text-slate-300">Hủy</button>
          <button disabled={busy} onClick={save} className="flex items-center gap-1 rounded-lg bg-[#00C853] px-4 py-2 text-sm font-black text-black disabled:opacity-50"><Save size={16} />{busy ? "Đang lưu..." : isNew ? "Thêm trận" : "Lưu thay đổi"}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Một dòng trận: sửa nhanh tỷ lệ ngay trên bảng ---------------- */
function OddCell({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return <input type="number" step="0.01" value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-14 rounded border border-transparent bg-transparent px-1 py-1 text-center text-xs tabular-nums text-white outline-none hover:border-[#1E293B] focus:border-[#00C853] focus:bg-[#0B111E]" />;
}

function MatchRow({ m, checked, onCheck, onEdit }: { m: PMatch; checked: boolean; onCheck: (v: boolean) => void; onEdit: () => void }) {
  const { saveMatch, deleteMatch, leagues } = usePredict();
  const [o, setO] = useState({ odds: m.odds, hdp: m.hdp, ou: m.ou });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const dirty = JSON.stringify(o) !== JSON.stringify({ odds: m.odds, hdp: m.hdp, ou: m.ou });
  const saveOdds = async () => { setBusy(true); const e = await saveMatch({ ...m, ...o }); setBusy(false); setMsg(e ?? "✓ Đã lưu"); };
  const del = async () => { if (!window.confirm(`Xóa trận ${m.home} vs ${m.away}?`)) return; const e = await deleteMatch(m.id); if (e) window.alert(e); };
  const toggleLock = async () => { setBusy(true); const e = await saveMatch({ ...m, locked: m.locked ? undefined : "Khóa khẩn cấp" }); setBusy(false); if (e) setMsg(e); };

  return (
    <tr className={`border-t border-[#1E293B] align-middle ${checked ? "bg-[#00C853]/5" : m.locked ? "bg-[#EF4444]/5" : ""}`}>
      <td className="px-2 py-2"><input type="checkbox" checked={checked} onChange={(e) => onCheck(e.target.checked)} aria-label="Chọn trận" className="h-4 w-4 accent-[#00C853]" /></td>
      <td className="px-2 py-2">
        <span className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-black ${m.status === "live" ? "bg-[#EF4444] text-white" : m.status === "upcoming" ? "bg-[#00C853] text-black" : "bg-[#334155] text-slate-200"}`}>{m.status === "live" ? `LIVE ${m.minute ?? 0}'` : STATUS_LABEL[m.status]}</span>
        {m.kind === "virtual" && <span className="ml-1 rounded bg-violet-500/20 px-1 py-0.5 text-[10px] font-bold text-violet-300">ẢO</span>}
      </td>
      <td className="max-w-[260px] px-2 py-2">
        <p className="truncate text-[11px] text-slate-500">{leagueLabelOf(m, leagues)}{m.status === "upcoming" && ` • ${m.date ?? vnIso(matchDay(m))} ${m.kickoff ?? ""}`}</p>
        <p className="truncate text-sm font-bold">{m.home} <span className="tabular-nums text-[#00C853]">{m.status === "upcoming" ? "vs" : `${m.score[0]}-${m.score[1]}`}</span> {m.away}</p>
      </td>
      <td className="whitespace-nowrap px-1 py-2"><OddCell value={o.odds.home} onChange={(n) => setO({ ...o, odds: { ...o.odds, home: n } })} /><OddCell value={o.odds.draw} onChange={(n) => setO({ ...o, odds: { ...o.odds, draw: n } })} /><OddCell value={o.odds.away} onChange={(n) => setO({ ...o, odds: { ...o.odds, away: n } })} /></td>
      <td className="whitespace-nowrap px-1 py-2"><OddCell value={o.hdp.line} onChange={(n) => setO({ ...o, hdp: { ...o.hdp, line: n } })} /><OddCell value={o.hdp.home} onChange={(n) => setO({ ...o, hdp: { ...o.hdp, home: n } })} /><OddCell value={o.hdp.away} onChange={(n) => setO({ ...o, hdp: { ...o.hdp, away: n } })} /></td>
      <td className="whitespace-nowrap px-1 py-2"><OddCell value={o.ou.line} onChange={(n) => setO({ ...o, ou: { ...o.ou, line: n } })} /><OddCell value={o.ou.over} onChange={(n) => setO({ ...o, ou: { ...o.ou, over: n } })} /><OddCell value={o.ou.under} onChange={(n) => setO({ ...o, ou: { ...o.ou, under: n } })} /></td>
      <td className="whitespace-nowrap px-2 py-2 text-right">
        {dirty && <button disabled={busy} onClick={saveOdds} className="mr-1 rounded-md bg-[#00C853] px-2 py-1 text-[11px] font-black text-black">Lưu</button>}
        {msg && !dirty && <span className="mr-1 text-[11px] text-[#00C853]">{msg}</span>}
        <button onClick={toggleLock} disabled={busy} title={m.locked ? "Mở khóa trận" : "Khóa trận"} className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${m.locked ? "bg-amber-500 text-black" : "text-slate-400 hover:bg-white/5"}`}>{m.locked ? <Lock size={15} /> : <LockOpen size={15} />}</button>
        <button onClick={onEdit} title="Sửa trận đấu" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-white/5"><Pencil size={15} /></button>
        <button onClick={del} title="Xóa trận đấu" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#EF4444] hover:bg-[#EF4444]/10"><Trash2 size={15} /></button>
      </td>
    </tr>
  );
}

/** Quản lý trận và kèo: lọc theo giải bên trái, sửa nhanh tỷ lệ, sửa toàn bộ trận, xóa từng trận hoặc hàng loạt. */
export default function MatchManager() {
  const { matches, leagues, deleteMatches } = usePredict();
  const [f, setF] = useState<LeagueFilterState>({ league: "all", status: "all", query: "" });
  const [modal, setModal] = useState<{ m: PMatch & { _leagueName?: string }; isNew: boolean } | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(30);
  const list = useMemo(() => filterMatches(matches, f), [matches, f]);
  const shown = list.slice(0, limit);
  const leagueLabel = f.league === "all" ? "Tất cả giải" : leagues.find((l) => l.key === f.league)?.label ?? f.league;
  const allShownChecked = shown.length > 0 && shown.every((m) => sel.has(m.id));

  const bulkDelete = async () => {
    const ids = [...sel].filter((id) => matches.some((m) => m.id === id));
    if (!ids.length || !window.confirm(`Xóa ${ids.length} trận đã chọn? Thao tác này không hoàn tác được (trừ khi khôi phục từ file sao lưu).`)) return;
    const e = await deleteMatches(ids);
    if (e) window.alert(e); else setSel(new Set());
  };

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <datalist id="gf-league-list">{leagues.map((l) => <option key={l.key} value={l.label} />)}</datalist>
      <LeagueSidebar title="Lọc giải đấu" matches={matches} leagues={leagues} value={f} onChange={(v) => { setF(v); setLimit(30); }} />
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold tracking-widest text-slate-400">{leagueLabel.toUpperCase()} • {list.length} TRẬN</h2>
          <div className="ml-auto flex flex-wrap gap-2">
            {sel.size > 0 && <button onClick={bulkDelete} className="flex items-center gap-1 rounded-lg bg-[#EF4444] px-3 py-2 text-xs font-black text-white"><Trash2 size={14} />Xóa {sel.size} trận đã chọn</button>}
            <button onClick={() => setModal({ m: emptyMatch(f.league === "all" ? "" : leagueLabel), isNew: true })} className="flex items-center gap-1 rounded-lg bg-[#00C853] px-3 py-2 text-xs font-black text-black"><Plus size={14} />Thêm trận đấu mới</button>
          </div>
        </div>
        <p className="text-xs text-slate-500">Bấm vào ô tỷ lệ để gõ số mới rồi bấm Lưu trên dòng đó. Bút chì để sửa mọi thông tin và kèo phụ.</p>
        <div className="overflow-x-auto rounded-xl border border-[#1E293B] bg-[#131C2E]">
          <table className="w-full min-w-[880px] text-left">
            <thead className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-2 py-2"><input type="checkbox" checked={allShownChecked} onChange={(e) => setSel(e.target.checked ? new Set([...sel, ...shown.map((m) => m.id)]) : new Set([...sel].filter((id) => !shown.some((m) => m.id === id))))} aria-label="Chọn tất cả" className="h-4 w-4 accent-[#00C853]" /></th>
                <th className="px-2 py-2">Trạng thái</th>
                <th className="px-2 py-2">Trận đấu</th>
                <th className="px-2 py-2">1 • X • 2</th>
                <th className="px-2 py-2">Chấp • Nhà • Khách</th>
                <th className="px-2 py-2">T/X • Tài • Xỉu</th>
                <th className="px-2 py-2 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((m) => (
                <MatchRow key={`${m.id}-${JSON.stringify([m.odds, m.hdp, m.ou])}`} m={m} checked={sel.has(m.id)}
                  onCheck={(c) => { const n = new Set(sel); if (c) n.add(m.id); else n.delete(m.id); setSel(n); }}
                  onEdit={() => setModal({ m, isNew: false })} />
              ))}
            </tbody>
          </table>
          {!list.length && <p className="p-8 text-center text-sm text-slate-400">Không có trận nào phù hợp.</p>}
        </div>
        {list.length > limit && <button onClick={() => setLimit(limit + 30)} className="w-full rounded-xl border border-[#1E293B] py-3 text-sm font-bold text-slate-300 hover:bg-white/5">Xem thêm ({list.length - limit} trận còn lại)</button>}
      </div>
      {modal && <MatchModal key={modal.m.id} initial={modal.m} isNew={modal.isNew} onClose={() => setModal(null)} />}
    </div>
  );
}
