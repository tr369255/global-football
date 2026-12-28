"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Layers, ListTree, Plus, Search, Sparkles, Trophy, X } from "lucide-react";
import { getMarkets, matchDay, vnIso, type LeagueInfo, type PMatch } from "@/lib/predict-data";
import { adminAction, LockToggle, NumCell, SettleDialog, Stepper, SyncBadge, useLiveMatches, useToast } from "./live";

const STATUS = [
  { k: "live", label: "LIVE", cls: "bg-red-500/15 text-red-300 border-red-500/40" },
  { k: "upcoming", label: "Sắp đá", cls: "bg-sky-500/15 text-sky-300 border-sky-500/40" },
  { k: "finished", label: "Kết thúc", cls: "bg-slate-500/20 text-slate-300 border-slate-500/40" },
] as const;
const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);

function TextCell({ value, onCommit, w = "w-full", className = "" }: { value: string; onCommit: (v: string) => void; w?: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => { if (draft === null) return; const v = draft.trim(); setDraft(null); if (v && v !== value) onCommit(v); };
  return (
    <input
      value={draft ?? value}
      onFocus={() => setDraft(value)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { setDraft(null); (e.target as HTMLInputElement).blur(); } }}
      className={`${w} h-7 rounded border border-transparent bg-transparent px-1.5 text-sm font-bold text-white outline-none hover:border-white/10 focus:border-sky-400 focus:bg-[#0a1020] ${className}`}
    />
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-col items-center gap-0.5"><span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</span>{children}</div>;
}

function Row({ m, leagues, canSettle, patch, onLock, onSettle, onExtras }: {
  m: PMatch; leagues: LeagueInfo[]; canSettle: boolean;
  patch: (m: PMatch, data: Record<string, unknown>, local: Partial<PMatch>) => void;
  onLock: () => void; onSettle: () => void; onExtras: () => void;
}) {
  const st = STATUS.find((s) => s.k === m.status)!;
  const fin = m.status === "finished";
  return (
    <tr className={`border-b border-white/5 align-middle ${m.locked ? "bg-red-500/[.06]" : "hover:bg-white/[.02]"}`}>
      {/* Thông tin trận */}
      <td className="py-2 pl-3 pr-2">
        <div className="flex items-center gap-1.5">
          <select value={m.leagueKey} onChange={(e) => { const l = leagues.find((x) => x.key === e.target.value); if (l) patch(m, { leagueKey: l.key, league: l.name }, { leagueKey: l.key, league: l.name }); }} className="h-6 max-w-[150px] rounded border border-white/10 bg-[#0a1020] px-1 text-[11px] font-bold text-slate-300">
            {leagues.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
          </select>
          <select value={m.status} onChange={(e) => patch(m, { status: e.target.value }, { status: e.target.value as PMatch["status"] })} className={`h-6 rounded border px-1 text-[11px] font-black ${st.cls}`}>
            {STATUS.map((s) => <option key={s.k} value={s.k} className="bg-[#0f172a] text-white">{s.label}</option>)}
          </select>
          {m.status === "live" && (
            <span className="flex items-center gap-1 text-[11px] font-bold text-red-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
              <NumCell value={m.minute ?? 0} step={1} w="w-[40px]" className="!h-6 !text-[11px]" onCommit={(v) => patch(m, { minute: v }, { minute: v, minuteAt: Date.now() })} />&apos;
            </span>
          )}
          {m.status === "upcoming" && (
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <input type="date" value={m.date ?? vnIso(matchDay(m))} onChange={(e) => e.target.value && patch(m, { date: e.target.value }, { date: e.target.value })} className="h-6 rounded border border-white/10 bg-[#0a1020] px-1 text-[11px] [color-scheme:dark]" />
              <TextCell value={m.kickoff ?? ""} w="w-[52px]" className="!h-6 !text-[11px] tabular-nums" onCommit={(v) => patch(m, { kickoff: v }, { kickoff: v })} />
            </span>
          )}
        </div>
        <div className="mt-1 grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-0.5">
          <TextCell value={m.home} onCommit={(v) => patch(m, { home: v }, { home: v })} />
          <Stepper size="sm" value={m.score[0]} onChange={(v) => patch(m, { score: [v, m.score[1]] }, { score: [v, m.score[1]] })} />
          <TextCell value={m.away} onCommit={(v) => patch(m, { away: v }, { away: v })} />
          <Stepper size="sm" value={m.score[1]} onChange={(v) => patch(m, { score: [m.score[0], v] }, { score: [m.score[0], v] })} />
        </div>
      </td>
      {/* 1X2 */}
      <td className="border-l border-white/5 px-2">
        <div className="flex gap-1">
          <Group label="Chủ"><NumCell value={m.odds.home} onCommit={(v) => patch(m, { odds: { home: v } }, { odds: { ...m.odds, home: v } })} /></Group>
          <Group label="Hòa"><NumCell value={m.odds.draw} onCommit={(v) => patch(m, { odds: { draw: v } }, { odds: { ...m.odds, draw: v } })} /></Group>
          <Group label="Khách"><NumCell value={m.odds.away} onCommit={(v) => patch(m, { odds: { away: v } }, { odds: { ...m.odds, away: v } })} /></Group>
        </div>
      </td>
      {/* HDP */}
      <td className="border-l border-white/5 px-2">
        <div className="flex gap-1">
          <Group label="Chấp chủ"><NumCell value={m.hdp.line} step={0.25} className="text-amber-200" onCommit={(v) => patch(m, { hdp: { line: v } }, { hdp: { ...m.hdp, line: Math.round(v * 4) / 4 } })} /></Group>
          <Group label={`Chủ ${sgn(m.hdp.line)}`}><NumCell value={m.hdp.home} onCommit={(v) => patch(m, { hdp: { home: v } }, { hdp: { ...m.hdp, home: v } })} /></Group>
          <Group label={`Khách ${sgn(-m.hdp.line)}`}><NumCell value={m.hdp.away} onCommit={(v) => patch(m, { hdp: { away: v } }, { hdp: { ...m.hdp, away: v } })} /></Group>
        </div>
      </td>
      {/* O/U */}
      <td className="border-l border-white/5 px-2">
        <div className="flex gap-1">
          <Group label="Mốc"><NumCell value={m.ou.line} step={0.25} className="text-amber-200" onCommit={(v) => patch(m, { ou: { line: v } }, { ou: { ...m.ou, line: Math.round(v * 4) / 4 } })} /></Group>
          <Group label="Tài"><NumCell value={m.ou.over} onCommit={(v) => patch(m, { ou: { over: v } }, { ou: { ...m.ou, over: v } })} /></Group>
          <Group label="Xỉu"><NumCell value={m.ou.under} onCommit={(v) => patch(m, { ou: { under: v } }, { ou: { ...m.ou, under: v } })} /></Group>
        </div>
      </td>
      {/* Phạt góc & Thẻ */}
      <td className="border-l border-white/5 px-2">
        <div className="grid grid-cols-[52px_auto_auto] items-center gap-x-1 gap-y-1 text-[11px] text-slate-400">
          <span>🚩 Góc</span>
          <Stepper size="sm" value={m.corners[0]} onChange={(v) => patch(m, { corners: [v, m.corners[1]] }, { corners: [v, m.corners[1]] })} />
          <Stepper size="sm" value={m.corners[1]} onChange={(v) => patch(m, { corners: [m.corners[0], v] }, { corners: [m.corners[0], v] })} />
          <span>🟨 Thẻ</span>
          <Stepper size="sm" tone="text-amber-300" value={m.yellow[0]} onChange={(v) => patch(m, { yellow: [v, m.yellow[1]] }, { yellow: [v, m.yellow[1]] })} />
          <Stepper size="sm" tone="text-amber-300" value={m.yellow[1]} onChange={(v) => patch(m, { yellow: [m.yellow[0], v] }, { yellow: [m.yellow[0], v] })} />
        </div>
      </td>
      {/* Trạng thái & Thao tác */}
      <td className="border-l border-white/5 px-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <LockToggle locked={!!m.locked} onToggle={onLock} />
            <button onClick={onExtras} title="Sinh 20 kèo phụ cho trận này" className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold text-violet-300 hover:bg-violet-500/15"><Layers size={12} />{m.markets ? `${getMarkets(m).length} kèo phụ` : `${getMarkets(m).length} mặc định`}</button>
          </div>
          {m.settledAt ? (
            <span className="rounded-md bg-emerald-500/10 px-2 py-1.5 text-center text-[11px] font-bold text-emerald-300">✓ Đã chốt {m.score[0]}-{m.score[1]}</span>
          ) : (
            <button disabled={!canSettle} onClick={onSettle} title={canSettle ? "Đối chiếu & trả thưởng vé Đơn + Xiên" : "Chỉ Super Admin / Admin"} className={`flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-black disabled:opacity-40 ${fin ? "bg-amber-400 text-black" : "border border-amber-400/50 text-amber-300 hover:bg-amber-400/10"}`}><Trophy size={12} />Chốt kèo trả thưởng</button>
          )}
        </div>
      </td>
    </tr>
  );
}

function CreateDialog({ leagues, onClose, onDone }: { leagues: LeagueInfo[]; onClose: () => void; onDone: (m: PMatch) => void }) {
  const [f, setF] = useState({ leagueKey: leagues[0]?.key ?? "epl", home: "", away: "", homeShort: "", awayShort: "", status: "upcoming", date: vnIso(0), kickoff: "20:00", h: 2.1, d: 3.3, a: 3.2, hl: -0.25, hh: 1.9, ha: 1.95, ol: 2.5, oo: 1.9, ou: 1.9 });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const inp = "h-9 rounded-lg border border-white/10 bg-[#0a1020] px-2.5 text-sm text-white outline-none focus:border-sky-400";
  const N = (k: keyof typeof f, label: string, step = 0.01) => (
    <label className="flex flex-col gap-1 text-xs font-semibold text-slate-400">{label}<input type="number" step={step} value={f[k] as number} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} className={`${inp} w-full tabular-nums`} /></label>
  );
  async function save() {
    if (!f.home.trim() || !f.away.trim()) { setErr("Nhập tên 2 đội."); return; }
    const l = leagues.find((x) => x.key === f.leagueKey);
    setBusy(true); setErr("");
    const match = {
      id: `c${Date.now().toString(36)}${Math.floor(Math.random() * 90 + 10)}`, leagueKey: f.leagueKey, league: l?.name ?? f.leagueKey.toUpperCase(),
      home: f.home.trim(), away: f.away.trim(), homeShort: f.homeShort, awayShort: f.awayShort, status: f.status, minute: f.status === "live" ? 1 : undefined,
      date: f.date, kickoff: f.kickoff, score: [0, 0], corners: [0, 0], yellow: [0, 0],
      odds: { home: f.h, draw: f.d, away: f.a }, hdp: { line: f.hl, home: f.hh, away: f.ha }, ou: { line: f.ol, over: f.oo, under: f.ou }, extra: 24,
    };
    const r = await adminAction({ action: "match_save", match });
    setBusy(false);
    if (!r.ok) { setErr(r.error ?? "Lỗi"); return; }
    onDone(r.match as PMatch);
  }
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-6" onClick={onClose}>
      <div className="w-[720px] rounded-2xl border border-white/10 bg-[#0f172a] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-black">+ Tạo trận & kèo mới</h3><button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10"><X size={18} /></button></div>
        <div className="grid grid-cols-4 gap-3">
          <label className="col-span-2 flex flex-col gap-1 text-xs font-semibold text-slate-400">Giải đấu
            <select value={f.leagueKey} onChange={(e) => setF({ ...f, leagueKey: e.target.value })} className={inp}>{leagues.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-400">Trạng thái
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={inp}><option value="upcoming">Sắp đá</option><option value="live">LIVE</option></select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-400">Ngày / giờ (VN)
            <div className="flex gap-1"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={`${inp} w-full [color-scheme:dark]`} /><input value={f.kickoff} onChange={(e) => setF({ ...f, kickoff: e.target.value })} className={`${inp} w-16`} /></div>
          </label>
          <label className="col-span-2 flex flex-col gap-1 text-xs font-semibold text-slate-400">Đội chủ nhà<input value={f.home} onChange={(e) => setF({ ...f, home: e.target.value })} placeholder="VD: Man City" className={inp} /></label>
          <label className="col-span-2 flex flex-col gap-1 text-xs font-semibold text-slate-400">Đội khách<input value={f.away} onChange={(e) => setF({ ...f, away: e.target.value })} placeholder="VD: Arsenal" className={inp} /></label>
          <label className="col-span-2 flex flex-col gap-1 text-xs font-semibold text-slate-400">Tên viết tắt chủ (logo)<input value={f.homeShort} onChange={(e) => setF({ ...f, homeShort: e.target.value })} placeholder="MCI" className={inp} /></label>
          <label className="col-span-2 flex flex-col gap-1 text-xs font-semibold text-slate-400">Tên viết tắt khách (logo)<input value={f.awayShort} onChange={(e) => setF({ ...f, awayShort: e.target.value })} placeholder="ARS" className={inp} /></label>
        </div>
        <p className="mb-2 mt-5 text-xs font-bold tracking-widest text-slate-500">TỶ LỆ KÈO</p>
        <div className="grid grid-cols-9 gap-2">
          {N("h", "1 Chủ")}{N("d", "X Hòa")}{N("a", "2 Khách")}
          {N("hl", "Chấp chủ", 0.25)}{N("hh", "HDP Chủ")}{N("ha", "HDP Khách")}
          {N("ol", "Mốc T/X", 0.25)}{N("oo", "Tài")}{N("ou", "Xỉu")}
        </div>
        {err && <p className="mt-3 text-sm font-bold text-red-400">{err}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-sm font-bold text-slate-300">Hủy</button>
          <button disabled={busy} onClick={save} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-black text-black disabled:opacity-50">{busy ? "Đang tạo..." : "Tạo trận & mở kèo"}</button>
        </div>
      </div>
    </div>
  );
}

export default function MatchesClient({ canSettle }: { canSettle: boolean }) {
  const { matches, leagues, loading, local, refresh, syncedAt, error } = useLiveMatches();
  const [league, setLeague] = useState<string>("all");
  const [status, setStatus] = useState<"all" | PMatch["status"]>("all");
  const [q, setQ] = useState("");
  const [gen, setGen] = useState("");
  const [create, setCreate] = useState(false);
  const [settle, setSettle] = useState<PMatch | null>(null);
  const toast = useToast();

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const order = { live: 0, upcoming: 1, finished: 2 } as const;
    return matches
      .filter((m) => league === "all" || m.leagueKey === league)
      .filter((m) => status === "all" || m.status === status)
      .filter((m) => !s || `${m.home} ${m.away} ${m.league}`.toLowerCase().includes(s))
      .sort((a, b) => order[a.status] - order[b.status] || matchDay(a) - matchDay(b) || (a.kickoff ?? "").localeCompare(b.kickoff ?? ""));
  }, [matches, league, status, q]);
  const counts = useMemo(() => ({ all: matches.length, live: matches.filter((m) => m.status === "live").length, upcoming: matches.filter((m) => m.status === "upcoming").length, finished: matches.filter((m) => m.status === "finished").length }), [matches]);

  const patch = async (m: PMatch, data: Record<string, unknown>, lp: Partial<PMatch>) => {
    local(m.id, lp);
    const r = await adminAction({ action: "patch", id: m.id, data });
    if (!r.ok) { toast.show(r.error ?? "Lỗi", true); refresh(); }
  };
  const lock = async (m: PMatch) => {
    local(m.id, { locked: m.locked ? undefined : "Admin khóa" });
    const r = await adminAction({ action: "lock_set", id: m.id, locked: !m.locked });
    if (!r.ok) { toast.show(r.error ?? "Lỗi", true); refresh(); }
  };
  const extras = async (id: string) => {
    const m = matches.find((x) => x.id === id);
    if (!m) { toast.show("Chọn 1 trận để sinh kèo phụ.", true); return; }
    const r = await adminAction({ action: "extras_gen", id });
    toast.show(r.ok ? `Đã sinh ${r.count} kèo phụ cho ${m.home} vs ${m.away}` : r.error ?? "Lỗi", !r.ok);
    refresh();
  };

  const sel = "h-10 rounded-lg border border-white/10 bg-[#0f1a2e] px-3 text-sm font-semibold text-slate-200 outline-none focus:border-sky-400";
  return (
    <>
      {/* Thanh công cụ */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#0c1628] p-3">
        <button onClick={() => setCreate(true)} className="flex h-10 items-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-sm font-black text-black hover:bg-emerald-400"><Plus size={16} />Tạo trận & kèo mới</button>
        <div className="flex items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/5 p-1">
          <select value={gen} onChange={(e) => setGen(e.target.value)} className="h-8 max-w-[230px] rounded-md bg-transparent px-2 text-sm text-slate-200 outline-none">
            <option value="" className="bg-[#0f172a]">Chọn trận…</option>
            {matches.filter((m) => m.status !== "finished").map((m) => <option key={m.id} value={m.id} className="bg-[#0f172a]">{m.home} vs {m.away}</option>)}
          </select>
          <button onClick={() => extras(gen)} className="flex h-8 items-center gap-1.5 rounded-md bg-violet-500 px-3 text-sm font-black text-white hover:bg-violet-400"><Sparkles size={15} />Sinh bộ kèo phụ tự động (20)</button>
        </div>
        <div className="mx-1 h-8 w-px bg-white/10" />
        <select value={league} onChange={(e) => setLeague(e.target.value)} className={sel}>
          <option value="all">Tất cả giải đấu</option>
          {leagues.filter((l) => matches.some((m) => m.leagueKey === l.key)).map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
        </select>
        <div className="flex rounded-lg border border-white/10 bg-[#0f1a2e] p-1 text-sm font-bold">
          {([["all", "Tất cả"], ["live", "LIVE"], ["upcoming", "Sắp đá"], ["finished", "Kết thúc"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setStatus(k)} className={`rounded-md px-3 py-1 ${status === k ? (k === "live" ? "bg-red-500 text-white" : "bg-sky-500 text-black") : "text-slate-400 hover:text-white"}`}>{l} <span className="opacity-70">{counts[k]}</span></button>
          ))}
        </div>
        <label className="relative ml-auto"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm đội, giải..." className={`${sel} w-56 pl-9`} /></label>
        <Link href="/admin/game" className="flex h-10 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-sm font-bold text-slate-300 hover:bg-white/5"><ListTree size={15} />Giải đấu, xóa trận & kèo phụ chi tiết</Link>
        <SyncBadge syncedAt={syncedAt} error={error} />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0f1a2e]">
        <table className="w-full min-w-[1240px] text-sm">
          <thead className="sticky top-[73px] z-10 bg-[#111d33]">
            <tr className="text-left text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="py-2.5 pl-3">Thông tin trận • Tỷ số</th>
              <th className="border-l border-white/5 px-2">Kèo 1X2</th>
              <th className="border-l border-white/5 px-2">Châu Á HDP</th>
              <th className="border-l border-white/5 px-2">Tài/Xỉu O/U</th>
              <th className="border-l border-white/5 px-2">Phạt góc & Thẻ</th>
              <th className="border-l border-white/5 px-3">Trạng thái & Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {list.map((m) => <Row key={m.id} m={m} leagues={leagues} canSettle={canSettle} patch={patch} onLock={() => lock(m)} onSettle={() => setSettle(m)} onExtras={() => extras(m.id)} />)}
          </tbody>
        </table>
        {loading && <p className="p-8 text-center text-sm text-slate-400">Đang tải dữ liệu trận…</p>}
        {!loading && !list.length && <p className="p-8 text-center text-sm text-slate-400">Không có trận phù hợp bộ lọc.</p>}
      </div>
      <p className="mt-3 text-xs text-slate-500">Sửa trực tiếp trong ô rồi nhấn Enter hoặc bấm ra ngoài để lưu. Mọi thay đổi hiện trên trang chủ trong khoảng 2–3 giây, không cần tải lại trang.</p>

      {create && <CreateDialog leagues={leagues} onClose={() => setCreate(false)} onDone={(m) => { setCreate(false); toast.show(`Đã tạo trận ${m.home} vs ${m.away}`); refresh(); }} />}
      {settle && <SettleDialog m={settle} onClose={() => setSettle(null)} onDone={(msg) => { setSettle(null); toast.show(msg); refresh(); }} />}
      {toast.el}
    </>
  );
}
