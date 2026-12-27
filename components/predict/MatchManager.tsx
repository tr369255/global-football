"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { usePredict } from "./PredictProvider";
import LeagueSidebar, { filterMatches, type LeagueFilterState } from "./LeagueSidebar";
import { defaultLine, matchDay, vnIso, leagueKeyFromName, type LeagueInfo, type PMatch } from "@/lib/predict-data";

const inputCls = "rounded-md border border-[#1E293B] bg-[#0B111E] px-2 py-1.5 text-sm tabular-nums text-white outline-none focus:border-[#00C853]";
const STATUS_LABEL: Record<PMatch["status"], string> = { live: "Đang đá", upcoming: "Sắp đá", finished: "Kết thúc" };

function NumField({ label, value, onChange, step = 0.01, w = "w-16" }: { label: string; value: number | undefined; onChange: (n: number) => void; step?: number; w?: string }) {
  return (
    <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">
      {label}
      <input type="number" step={step} value={value ?? ""} onChange={(e) => onChange(Number(e.target.value))} className={`${inputCls} ${w} px-1.5 py-1 text-xs`} />
    </label>
  );
}

/** Tìm giải theo tên Admin gõ: trùng giải có sẵn thì dùng mã giải đó, nếu không tạo giải mới. */
function resolveLeague(name: string, leagues: LeagueInfo[]) {
  const t = name.trim();
  const hit = leagues.find((l) => l.label.toLowerCase() === t.toLowerCase() || l.name.toLowerCase() === t.toLowerCase());
  return hit ? { leagueKey: hit.key, league: hit.name } : { leagueKey: leagueKeyFromName(t), league: t.toUpperCase() };
}

function MatchEditor({ m }: { m: PMatch }) {
  const { saveMatch, deleteMatch, toggleLock, leagues } = usePredict();
  const [v, setV] = useState<PMatch>(m);
  const [leagueName, setLeagueName] = useState(leagues.find((l) => l.key === m.leagueKey)?.label ?? m.league);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(m) || leagueName !== (leagues.find((l) => l.key === m.leagueKey)?.label ?? m.league);
  const set = (patch: Partial<PMatch>) => { setV({ ...v, ...patch }); setMsg(null); };

  const save = async () => {
    setBusy(true);
    const err = await saveMatch({ ...v, ...resolveLeague(leagueName, leagues) });
    setBusy(false);
    setMsg(err ? { ok: false, text: err } : { ok: true, text: "Đã lưu, Trang chủ đã cập nhật" });
  };

  return (
    <div className={`rounded-xl border p-4 ${m.locked ? "border-[#EF4444]/50 bg-[#EF4444]/5" : "border-[#1E293B] bg-[#131C2E]"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded px-1.5 py-0.5 text-[11px] font-black ${m.status === "live" ? "bg-[#EF4444] text-white" : m.status === "upcoming" ? "bg-[#00C853] text-black" : "bg-[#334155] text-slate-200"}`}>
          {m.status === "live" ? `LIVE ${m.minute ?? 0}'` : STATUS_LABEL[m.status]}
        </span>
        <input list="gf-league-list" value={leagueName} onChange={(e) => { setLeagueName(e.target.value); setMsg(null); }} className={`${inputCls} w-52 py-1 text-xs`} aria-label="Giải đấu" />
        {m.locked && <span className="text-xs font-bold text-[#F59E0B]">🔒 {m.locked}</span>}
        <span className="ml-auto text-[11px] text-slate-500">#{m.id}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Đội nhà<input value={v.home} onChange={(e) => set({ home: e.target.value })} className={`${inputCls} w-36`} /></label>
        <NumField label="Bàn" value={v.score[0]} step={1} w="w-14" onChange={(n) => set({ score: [Math.max(0, Math.round(n)), v.score[1]] })} />
        <span className="pb-2 font-black text-slate-500">–</span>
        <NumField label="Bàn" value={v.score[1]} step={1} w="w-14" onChange={(n) => set({ score: [v.score[0], Math.max(0, Math.round(n))] })} />
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Đội khách<input value={v.away} onChange={(e) => set({ away: e.target.value })} className={`${inputCls} w-36`} /></label>
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Trạng thái
          <select value={v.status} onChange={(e) => set({ status: e.target.value as PMatch["status"], minute: e.target.value === "live" ? v.minute ?? 1 : v.minute })} className={`${inputCls} py-1 text-xs`}>
            <option value="live">Đang đá (LIVE)</option><option value="upcoming">Sắp đá</option><option value="finished">Kết thúc</option>
          </select>
        </label>
        {v.status === "live" && <NumField label="Phút" value={v.minute} step={1} w="w-14" onChange={(n) => set({ minute: Math.max(0, Math.round(n)) })} />}
        {v.status === "upcoming" && (
          <>
            <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Ngày đá
              <input type="date" min={vnIso(0)} value={v.date ?? vnIso(matchDay(v))} onChange={(e) => e.target.value && set({ date: e.target.value, day: Math.max(0, matchDay({ date: e.target.value })) })} className={`${inputCls} py-1 text-xs`} />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Giờ<input type="time" value={v.kickoff ?? ""} onChange={(e) => set({ kickoff: e.target.value })} className={`${inputCls} py-1 text-xs`} /></label>
          </>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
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

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button onClick={() => toggleLock(m.id)} className={`rounded-lg px-3 py-2 text-xs font-black ${m.locked ? "border border-[#1E293B] text-slate-300" : "bg-[#F59E0B] text-black"}`}>{m.locked ? "🔓 Mở kèo" : "🔒 Khóa kèo"}</button>
          {confirmDel ? (
            <span className="flex items-center gap-1 rounded-lg border border-[#EF4444]/50 px-2 py-1 text-xs">
              Xóa trận này?
              <button disabled={busy} onClick={async () => { setBusy(true); const err = await deleteMatch(m.id); setBusy(false); if (err) { setMsg({ ok: false, text: err }); setConfirmDel(false); } }} className="rounded bg-[#EF4444] px-2 py-1 font-black text-white">Xóa</button>
              <button onClick={() => setConfirmDel(false)} className="rounded px-2 py-1 text-slate-300">Hủy</button>
            </span>
          ) : (
            <button onClick={() => setConfirmDel(true)} className="flex items-center gap-1 rounded-lg border border-[#EF4444]/50 px-3 py-2 text-xs font-black text-[#EF4444]"><Trash2 size={14} />Xóa</button>
          )}
          {dirty && <button onClick={() => { setV(m); setLeagueName(leagues.find((l) => l.key === m.leagueKey)?.label ?? m.league); setMsg(null); }} className="rounded-lg border border-[#1E293B] px-3 py-2 text-xs font-bold text-slate-300">Hoàn tác</button>}
          <button disabled={busy || !dirty} onClick={save} className="flex items-center gap-1 rounded-lg bg-[#00C853] px-3 py-2 text-xs font-black text-black disabled:opacity-40"><Save size={14} />{busy ? "Đang lưu..." : "Lưu"}</button>
        </div>
      </div>
      {msg && <p className={`mt-2 text-xs font-bold ${msg.ok ? "text-[#00C853]" : "text-[#EF4444]"}`}>{msg.ok ? "✓ " : "⚠ "}{msg.text}</p>}
    </div>
  );
}

function AddMatchForm({ onDone }: { onDone: () => void }) {
  const { saveMatch, leagues } = usePredict();
  const [f, setF] = useState({ league: "", home: "", away: "", status: "upcoming" as PMatch["status"], date: vnIso(0), kickoff: "19:00", minute: 1, s1: 0, s2: 0, h: 2.1, d: 3.3, a: 3.2, ol: 2.5 });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setErr(null); };

  const submit = async () => {
    if (!f.league.trim() || !f.home.trim() || !f.away.trim()) return setErr("Nhập đủ giải đấu, đội nhà và đội khách.");
    if (!(f.h > 1 && f.d > 1 && f.a > 1)) return setErr("Tỷ lệ 1X2 phải lớn hơn 1.");
    const short = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 3).toUpperCase();
    const m: PMatch = {
      id: `c${Date.now().toString(36)}`,
      ...resolveLeague(f.league, leagues),
      home: f.home.trim(), away: f.away.trim(),
      homeShort: short(f.home), awayShort: short(f.away), homeLogo: short(f.home), awayLogo: short(f.away),
      status: f.status,
      minute: f.status === "live" ? f.minute : undefined,
      day: f.status === "upcoming" ? Math.max(0, matchDay({ date: f.date })) : undefined,
      date: f.status === "upcoming" ? f.date : undefined,
      kickoff: f.status === "upcoming" ? f.kickoff : undefined,
      score: f.status === "upcoming" ? [0, 0] : [f.s1, f.s2],
      corners: [0, 0], yellow: [0, 0],
      odds: { home: f.h, draw: f.d, away: f.a },
      hdp: { line: defaultLine(f.h, f.a), home: 1.9, away: 1.9 },
      ou: { line: f.ol, over: 1.9, under: 1.9 },
      extra: 24,
    };
    setBusy(true);
    const e = await saveMatch(m);
    setBusy(false);
    if (e) return setErr(e);
    onDone();
  };

  return (
    <div className="rounded-xl border border-[#00C853]/60 bg-[#131C2E] p-4">
      <h3 className="mb-3 text-sm font-black">➕ Thêm trận đấu mới</h3>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Giải đấu (chọn hoặc gõ tên mới)
          <input list="gf-league-list" value={f.league} onChange={(e) => set({ league: e.target.value })} placeholder="VD: Ngoại hạng Anh" className={`${inputCls} w-60`} />
        </label>
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Đội nhà<input value={f.home} onChange={(e) => set({ home: e.target.value })} className={`${inputCls} w-40`} /></label>
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Đội khách<input value={f.away} onChange={(e) => set({ away: e.target.value })} className={`${inputCls} w-40`} /></label>
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Trạng thái
          <select value={f.status} onChange={(e) => set({ status: e.target.value as PMatch["status"] })} className={inputCls}>
            <option value="upcoming">Sắp đá</option><option value="live">Đang đá (LIVE)</option><option value="finished">Kết thúc</option>
          </select>
        </label>
        {f.status === "upcoming" && (
          <>
            <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Ngày đá (chọn ngày bất kỳ)
              <input type="date" min={vnIso(0)} value={f.date} onChange={(e) => e.target.value && set({ date: e.target.value })} className={inputCls} />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Giờ<input type="time" value={f.kickoff} onChange={(e) => set({ kickoff: e.target.value })} className={inputCls} /></label>
          </>
        )}
        {f.status === "live" && <NumField label="Phút" value={f.minute} step={1} w="w-14" onChange={(n) => set({ minute: Math.max(0, Math.round(n)) })} />}
        {f.status !== "upcoming" && (
          <>
            <NumField label="Bàn nhà" value={f.s1} step={1} w="w-16" onChange={(n) => set({ s1: Math.max(0, Math.round(n)) })} />
            <NumField label="Bàn khách" value={f.s2} step={1} w="w-16" onChange={(n) => set({ s2: Math.max(0, Math.round(n)) })} />
          </>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <NumField label="1" value={f.h} onChange={(n) => set({ h: n })} />
        <NumField label="X" value={f.d} onChange={(n) => set({ d: n })} />
        <NumField label="2" value={f.a} onChange={(n) => set({ a: n })} />
        <NumField label="Tài/Xỉu" value={f.ol} step={0.25} onChange={(n) => set({ ol: n })} />
        <p className="pb-2 text-[11px] text-slate-500">Kèo chấp tự tính từ 1X2, sửa lại sau khi thêm.</p>
        <div className="ml-auto flex gap-2">
          <button onClick={onDone} className="rounded-lg border border-[#1E293B] px-3 py-2 text-xs font-bold text-slate-300">Hủy</button>
          <button disabled={busy} onClick={submit} className="rounded-lg bg-[#00C853] px-4 py-2 text-xs font-black text-black disabled:opacity-50">{busy ? "Đang thêm..." : "✓ Thêm trận"}</button>
        </div>
      </div>
      {err && <p className="mt-2 text-xs font-bold text-[#EF4444]">⚠ {err}</p>}
    </div>
  );
}

/** Quản lý toàn bộ trận và kèo: lọc theo giải bên trái, sửa tỷ số, tỷ lệ, xóa, thêm trận. */
export default function MatchManager({ isSuper }: { isSuper?: boolean }) {
  const { matches, leagues, resetMatches } = usePredict();
  const [f, setF] = useState<LeagueFilterState>({ league: "all", status: "all", query: "" });
  const [adding, setAdding] = useState(false);
  const [limit, setLimit] = useState(20);
  const list = useMemo(() => filterMatches(matches, f), [matches, f]);
  const leagueLabel = f.league === "all" ? "Tất cả giải" : leagues.find((l) => l.key === f.league)?.label ?? f.league;

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <datalist id="gf-league-list">{leagues.map((l) => <option key={l.key} value={l.label} />)}</datalist>
      <LeagueSidebar title="Lọc giải đấu" matches={matches} leagues={leagues} value={f} onChange={(v) => { setF(v); setLimit(20); }} />
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold tracking-widest text-slate-400">{leagueLabel.toUpperCase()} • {list.length} TRẬN</h2>
          <div className="ml-auto flex gap-2">
            {isSuper && <button onClick={async () => { if (window.confirm("Khôi phục 50 trận mẫu? Mọi trận đã thêm/sửa sẽ bị thay thế.")) { const e = await resetMatches(); if (e) window.alert(e); } }} className="flex items-center gap-1 rounded-lg border border-[#1E293B] px-3 py-2 text-xs font-bold text-slate-300"><RotateCcw size={14} />Khôi phục mẫu</button>}
            <button onClick={() => setAdding(true)} className="flex items-center gap-1 rounded-lg bg-[#00C853] px-3 py-2 text-xs font-black text-black"><Plus size={14} />Thêm trận</button>
          </div>
        </div>
        {adding && <AddMatchForm onDone={() => setAdding(false)} />}
        {list.slice(0, limit).map((m) => <MatchEditor key={`${m.id}-${JSON.stringify(m)}`} m={m} />)}
        {!list.length && <p className="rounded-xl border border-dashed border-[#1E293B] p-8 text-center text-sm text-slate-400">Không có trận nào phù hợp.</p>}
        {list.length > limit && <button onClick={() => setLimit(limit + 20)} className="w-full rounded-xl border border-[#1E293B] py-3 text-sm font-bold text-slate-300 hover:bg-white/5">Xem thêm {Math.min(20, list.length - limit)} trận ({list.length - limit} còn lại)</button>}
      </div>
    </div>
  );
}
