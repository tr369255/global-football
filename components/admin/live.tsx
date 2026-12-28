"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Lock, LockOpen, Minus, Plus, Trophy, X } from "lucide-react";
import { initialMatches, LEAGUES, liveMinute, mergeLeagues, type LeagueInfo, type PMatch } from "@/lib/predict-data";

export const POLL_MS = 2500;

type Res = { ok: boolean; error?: string; [k: string]: unknown };
let queue: Promise<unknown> = Promise.resolve();
let inflight = 0;
let lastWrite = 0;
/** Đang có thay đổi chưa lưu xong → bỏ qua lượt đồng bộ để không ghi đè cập nhật lạc quan trên màn hình. */
const writing = (since: number) => inflight > 0 || lastWrite > since - 300;
/** Gọi API thao tác Admin – xếp hàng tuần tự để bấm +/- nhanh không bị mất thay đổi. */
export function adminAction(payload: Record<string, unknown>): Promise<Res> {
  const run = async (): Promise<Res> => {
    try {
      const r = await fetch("/api/predict/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { try { localStorage.setItem("gf_sync", String(Date.now())); } catch {} }
      return r.ok ? { ok: true, ...d } : { ok: false, error: d.error ?? "Thao tác thất bại." };
    } catch {
      return { ok: false, error: "Mất kết nối máy chủ." };
    }
  };
  inflight++;
  const p = queue.then(run, run).finally(() => { inflight--; lastWrite = Date.now(); });
  queue = p.catch(() => undefined);
  return p;
}

type Ov = Partial<PMatch> & { locked?: string | null };
function applyOv(ms: PMatch[], ov: Record<string, Ov>): PMatch[] {
  return ms.map((m) => {
    const o = ov[m.id];
    if (!o) return m;
    const { locked, ...rest } = o;
    return { ...m, ...rest, locked: locked === undefined ? m.locked : locked ?? undefined };
  });
}

/** Đọc trận & kèo 2,5 giây/lần – cùng nguồn dữ liệu với trang chủ. */
export function useLiveMatches() {
  const [base, setBase] = useState<PMatch[] | null>(null);
  const [leagueList, setLeagueList] = useState<LeagueInfo[]>(LEAGUES);
  const [skew, setSkew] = useState(0);
  const [tick, setTick] = useState(0); // thời điểm (ms) cập nhật ở trình duyệt, 0 khi đang dựng sẵn trang
  const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const startedAt = Date.now();
      const r = await fetch("/api/predict", { cache: "no-store" });
      const d = await r.json();
      const ov = (d.overrides ?? {}) as Record<string, Ov>;
      if (!writing(startedAt)) setBase(applyOv(Array.isArray(d.matches) ? (d.matches as PMatch[]) : initialMatches, ov));
      if (Array.isArray(d.leagues) && d.leagues.length) setLeagueList(d.leagues as LeagueInfo[]);
      if (typeof d.now === "number") setSkew(d.now - Date.now());
      setTick(Date.now());
      setSyncedAt(Date.now());
      setError(false);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    const id = setInterval(() => { if (!document.hidden) { refresh(); setTick(Date.now()); } }, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  const matches = useMemo(() => {
    if (!tick) return base ?? [];
    const now = tick + skew;
    return (base ?? []).map((m) => (m.status === "live" ? { ...m, minute: liveMinute(m, now) } : m));
  }, [base, skew, tick]);

  /** Cập nhật lạc quan 1 trận trên giao diện trước khi máy chủ trả lời. */
  const local = useCallback((id: string, patch: Partial<PMatch>) => setBase((b) => (b ?? []).map((m) => (m.id === id ? { ...m, ...patch } : m))), []);

  const leagues = useMemo(() => mergeLeagues([], base ?? [], leagueList), [base, leagueList]);
  return { matches, leagues, loading: base === null, refresh, local, syncedAt, error };
}

export function SyncBadge({ syncedAt, error }: { syncedAt: number | null; error: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-bold ${error ? "border-red-500/40 bg-red-500/10 text-red-300" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"}`}>
      <span className={`h-2 w-2 rounded-full ${error ? "bg-red-400" : "animate-pulse bg-emerald-400"}`} />
      {error ? "Mất đồng bộ" : `Đồng bộ ${POLL_MS / 1000}s${syncedAt ? ` • ${new Date(syncedAt).toLocaleTimeString("vi-VN", { hour12: false })}` : ""}`}
    </span>
  );
}

/** Nút +/- tăng giảm nhanh (bàn thắng, phạt góc, thẻ). */
export function Stepper({ value, onChange, size = "md", tone = "text-white" }: { value: number; onChange: (v: number) => void; size?: "sm" | "md"; tone?: string }) {
  const btn = size === "sm" ? "h-5 w-5" : "h-7 w-7";
  return (
    <span className="inline-flex items-center gap-0.5">
      <button type="button" aria-label="Giảm" onClick={() => onChange(Math.max(0, value - 1))} className={`${btn} flex items-center justify-center rounded bg-white/5 text-slate-300 hover:bg-white/15`}><Minus size={size === "sm" ? 11 : 14} /></button>
      <b className={`${size === "sm" ? "w-5 text-xs" : "w-7 text-lg"} text-center tabular-nums ${tone}`}>{value}</b>
      <button type="button" aria-label="Tăng" onClick={() => onChange(value + 1)} className={`${btn} flex items-center justify-center rounded bg-white/5 text-slate-300 hover:bg-white/15`}><Plus size={size === "sm" ? 11 : 14} /></button>
    </span>
  );
}

/** Công tắc gạt Khóa/Mở kèo tức thì. */
export function LockToggle({ locked, onToggle, label = true }: { locked: boolean; onToggle: () => void; label?: boolean }) {
  return (
    <button type="button" onClick={onToggle} title={locked ? "Đang khóa – bấm để mở kèo" : "Đang mở – bấm để khóa kèo"} className="inline-flex items-center gap-2">
      <span className={`relative h-6 w-11 rounded-full transition ${locked ? "bg-red-500" : "bg-emerald-500"}`}>
        <span className={`absolute top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-slate-900 transition-all ${locked ? "left-[22px]" : "left-0.5"}`}>{locked ? <Lock size={11} /> : <LockOpen size={11} />}</span>
      </span>
      {label && <span className={`text-xs font-bold ${locked ? "text-red-300" : "text-emerald-300"}`}>{locked ? "Đã khóa" : "Đang mở"}</span>}
    </button>
  );
}

/** Ô số chỉnh sửa trực tiếp: lưu khi rời ô hoặc nhấn Enter. Không bị dữ liệu đồng bộ ghi đè khi đang gõ. */
export function NumCell({ value, onCommit, step = 0.01, w = "w-[58px]", className = "" }: { value: number; onCommit: (v: number) => void; step?: number; w?: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const shown = draft ?? String(value);
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft.replace(",", "."));
    setDraft(null);
    if (Number.isFinite(n) && n !== value) { onCommit(n); setFlash(true); setTimeout(() => setFlash(false), 900); }
  };
  return (
    <input
      inputMode="decimal"
      step={step}
      value={shown}
      onFocus={(e) => { setDraft(String(value)); e.currentTarget.select(); }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { setDraft(null); (e.target as HTMLInputElement).blur(); } }}
      className={`${w} h-7 rounded border bg-[#0a1020] px-1.5 text-center text-[13px] font-semibold tabular-nums text-white outline-none transition focus:border-sky-400 ${flash ? "border-emerald-400 bg-emerald-500/15" : "border-white/10"} ${className}`}
    />
  );
}

/** Hộp xác nhận "Chốt kết quả" – nhập/kiểm tra tỷ số cuối, phạt góc, thẻ, tỷ số hiệp 1. */
export function SettleDialog({ m, onClose, onDone }: { m: PMatch; onClose: () => void; onDone: (msg: string) => void }) {
  const [score, setScore] = useState<[number, number]>([...m.score]);
  const [corners, setCorners] = useState<[number, number]>([...m.corners]);
  const [yellow, setYellow] = useState<[number, number]>([...m.yellow]);
  const [ht, setHt] = useState<[number, number] | null>(m.ht ? [...m.ht] : null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const row = (label: string, v: [number, number], set: (x: [number, number]) => void) => (
    <div className="grid grid-cols-[130px_1fr_1fr] items-center gap-3 py-2">
      <span className="text-sm text-slate-300">{label}</span>
      <Stepper value={v[0]} onChange={(x) => set([x, v[1]])} />
      <Stepper value={v[1]} onChange={(x) => set([v[0], x])} />
    </div>
  );
  async function go() {
    setBusy(true); setErr("");
    const r = await adminAction({ action: "settle", id: m.id, final: { score, corners, yellow, ht } });
    setBusy(false);
    if (!r.ok) { setErr(r.error ?? "Lỗi"); return; }
    const x = r.result as { checked: number; won: number; lost: number; refunded: number; pending: number; paidPoints: number };
    onDone(`Đã chốt ${m.home} ${score[0]}-${score[1]} ${m.away}: ${x.checked} vé • ${x.won} thắng (+${x.paidPoints.toLocaleString("vi-VN")} điểm) • ${x.lost} thua • ${x.refunded} hoàn • ${x.pending} vé xiên chờ trận khác`);
  }
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-6" onClick={onClose}>
      <div className="w-[560px] rounded-2xl border border-white/10 bg-[#0f172a] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-amber-300">CHỐT KẾT QUẢ & TRẢ THƯỞNG</p>
            <h3 className="mt-1 text-xl font-black">{m.home} <span className="text-slate-500">vs</span> {m.away}</h3>
            <p className="text-sm text-slate-400">{m.league}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10"><X size={18} /></button>
        </div>
        <div className="mt-4 grid grid-cols-[130px_1fr_1fr] gap-3 text-xs font-bold text-slate-500"><span /><span>{m.homeShort} (Chủ)</span><span>{m.awayShort} (Khách)</span></div>
        <div className="divide-y divide-white/5">
          {row("Tỷ số chung cuộc", score, setScore)}
          {row("Phạt góc", corners, setCorners)}
          {row("Thẻ vàng", yellow, setYellow)}
          {ht ? row("Tỷ số hiệp 1", ht, setHt) : (
            <div className="flex items-center justify-between py-2 text-sm"><span className="text-slate-300">Tỷ số hiệp 1</span><button onClick={() => setHt([0, 0])} className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-300 hover:bg-white/5">+ Nhập tỷ số hiệp 1</button></div>
          )}
        </div>
        <p className="mt-3 rounded-lg bg-white/5 p-3 text-xs leading-5 text-slate-400">Hệ thống đối chiếu toàn bộ vé Cược Đơn và từng chân của vé Xiên thẳng / Xiên hệ thống có trận này, rồi tự cộng điểm thưởng cho vé thắng. Kèo hiệp 1 không có tỷ số hiệp 1 sẽ được hoàn điểm. Trận chuyển sang “Kết thúc”.</p>
        {err && <p className="mt-3 text-sm font-bold text-red-400">{err}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-sm font-bold text-slate-300 hover:bg-white/5">Hủy</button>
          <button disabled={busy} onClick={go} className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-black text-black hover:bg-amber-300 disabled:opacity-50"><Trophy size={16} />{busy ? "Đang chốt..." : "Chốt kết quả & trả thưởng"}</button>
        </div>
      </div>
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(null), 5000); return () => clearTimeout(id); }, [msg]);
  const el = msg ? (
    <div className={`fixed bottom-6 right-6 z-[90] flex max-w-[560px] items-start gap-2 rounded-xl border px-4 py-3 text-sm font-bold shadow-2xl ${msg.bad ? "border-red-500/50 bg-[#2a0f14] text-red-200" : "border-emerald-500/50 bg-[#0d2a20] text-emerald-200"}`}>
      {msg.bad ? <X size={18} className="shrink-0" /> : <CheckCircle2 size={18} className="shrink-0" />}<span>{msg.text}</span>
    </div>
  ) : null;
  return { show: (text: string, bad = false) => setMsg({ text, bad }), el };
}
