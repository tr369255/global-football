"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { initialMatches, LEAGUES, liveMinute, mergeLeagues, type LeagueInfo, type PMatch } from "@/lib/predict-data";

// Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền.
export const START_POINTS = 0; // Tài khoản mới bắt đầu 0 điểm; Admin cộng điểm thủ công.

export type Selection = { matchId: string; match: string; market: string; pick: string; odd: number; key: string };
export type BetKind = "single" | "acca" | "system";
export type TicketStatus = "running" | "paid" | "cancelled" | "lost" | "void";
export type Ticket = { code: string; user?: string; selection: Selection; stake: number; payout: number; at: string; status?: TicketStatus };
export type Override = Partial<Pick<PMatch, "odds" | "hdp" | "ou">> & { locked?: string | null };
export type PredictConfig = { maxStake: number; open: boolean };
const SYNC_KEY = "gf_sync";
const CACHE_KEY = "gf_data_cache";
const DEFAULT_CFG: PredictConfig = { maxStake: 20_000_000, open: true };

type Ctx = {
  matches: PMatch[];
  leagues: LeagueInfo[]; // tất cả giải (kể cả giải đang ẩn) – dùng cho /admin
  visibleLeagues: LeagueInfo[]; // giải đang hiển thị ngoài Trang chủ
  publicMatches: PMatch[]; // trận thuộc giải đang hiển thị
  points: number;
  tickets: Ticket[];
  selections: Selection[];
  config: PredictConfig;
  select: (s: Selection) => void;
  remove: (key: string) => void;
  clear: () => void;
  slipOpen: boolean;
  setSlipOpen: (v: boolean) => void;
  user: string | null;
  placeBets: (kind: BetKind, bets: { legs: Selection[]; stake: number }[], label?: string) => Promise<{ ok: true; codes: string[]; points: number } | { ok: false; error: string }>;
  saveOdds: (id: string, o: Override) => Promise<void>;
  toggleLock: (id: string) => Promise<void>;
  setTicketStatus: (code: string, status: TicketStatus) => Promise<string | null>;
  setConfig: (c: PredictConfig) => Promise<void>;
  loadAll: () => void;
  saveMatch: (m: PMatch) => Promise<string | null>;
  deleteMatch: (id: string) => Promise<string | null>;
  resetMatches: () => Promise<string | null>;
  deleteMatches: (ids: string[]) => Promise<string | null>;
  saveLeague: (l: LeagueInfo) => Promise<string | null>;
  deleteLeague: (key: string) => Promise<string | null>;
  resetAll: () => Promise<string | null>;
  importBackup: (b: { matches: unknown; leagues: unknown }) => Promise<string | null>;
};

const C = createContext<Ctx | null>(null);
export const usePredict = () => {
  const c = useContext(C);
  if (!c) throw new Error("usePredict must be inside PredictProvider");
  return c;
};

function applyOverrides(ms: PMatch[], ov: Record<string, Override>): PMatch[] {
  return ms.map((m) => {
    const o = ov[m.id];
    if (!o) return m;
    const { locked, ...rest } = o;
    return { ...m, ...rest, locked: locked === undefined ? m.locked : locked ?? undefined };
  });
}

export default function PredictProvider({ children }: { children: React.ReactNode }) {
  const [base, setBase] = useState<PMatch[]>(initialMatches);
  const [leagueList, setLeagueList] = useState<LeagueInfo[]>(LEAGUES);
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [points, setPoints] = useState(0);
  const [user, setUser] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [config, setCfg] = useState<PredictConfig>(DEFAULT_CFG);
  const [selections, setSelections] = useState<Selection[]>([]);
  const [slipOpen, setSlipOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [tick, setTick] = useState(0); // giờ trình duyệt (ms) để phút LIVE tự chạy; 0 khi dựng sẵn trang
  const [skew, setSkew] = useState(0); // lệch giờ máy chủ – trình duyệt

  // Dữ liệu dùng chung lưu trong cơ sở dữ liệu; tải lại mỗi 10 giây để mọi người thấy thay đổi của admin.
  const refresh = useCallback(async (wantAll: boolean) => {
    try {
      const r = await fetch(`/api/predict${wantAll ? "?all=1" : ""}`, { cache: "no-store" });
      const d = await r.json();
      setOverrides(d.overrides ?? {});
      if (typeof d.now === "number") setSkew(d.now - Date.now());
      setTick(Date.now());
      // Danh sách trận dùng chung do Admin quản lý (null = chưa chỉnh sửa, dùng dữ liệu mẫu).
      if (Array.isArray(d.matches)) setBase(d.matches as PMatch[]);
      if (Array.isArray(d.leagues) && d.leagues.length) setLeagueList(d.leagues as LeagueInfo[]);
      // Bản sao trong localStorage để tải lại trang (F5) là có dữ liệu ngay.
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ matches: Array.isArray(d.matches) ? d.matches : null, leagues: d.leagues ?? null })); } catch {}
      setCfg({ ...DEFAULT_CFG, ...d.config });
      setUser(d.me?.username ?? null);
      setPoints(d.me?.points ?? 0);
      setTickets(d.tickets ?? []);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(c?.matches)) setBase(c.matches);
      if (Array.isArray(c?.leagues) && c.leagues.length) setLeagueList(c.leagues);
    } catch {}
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh(all);
    // Đồng bộ thời gian thực: tải lại 2,5 giây/lần (khi tab đang mở) để thay đổi của Admin hiện ra ngay, không cần F5.
    const id = setInterval(() => { if (!document.hidden) { refresh(all); setTick(Date.now()); } }, 2_500);
    const onFocus = () => refresh(all);
    // Admin lưu ở tab khác trên cùng trình duyệt → Trang chủ cập nhật tức thì qua localStorage.
    const onStorage = (e: StorageEvent) => { if (e.key === SYNC_KEY) refresh(all); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    return () => { clearInterval(id); window.removeEventListener("focus", onFocus); window.removeEventListener("storage", onStorage); };
  }, [all, refresh]);

  const matches = useMemo(() => {
    const ms = applyOverrides(base, overrides);
    if (!tick) return ms;
    return ms.map((m) => (m.status === "live" && m.minuteAt ? { ...m, minute: liveMinute(m, tick + skew) } : m));
  }, [base, overrides, tick, skew]);
  const leagues = useMemo(() => mergeLeagues([], base, leagueList), [leagueList, base]);
  const visibleLeagues = useMemo(() => leagues.filter((l) => !l.hidden), [leagues]);
  const publicMatches = useMemo(() => {
    const hidden = new Set(leagues.filter((l) => l.hidden).map((l) => l.key));
    return matches.filter((m) => !hidden.has(m.leagueKey));
  }, [matches, leagues]);
  // Chọn kèo: bấm lại để bỏ; chọn kèo khác cùng trận thì thay bằng kèo mới nhất.
  const select = useCallback((s: Selection) => setSelections((cur) => (cur.some((x) => x.key === s.key) ? cur.filter((x) => x.key !== s.key) : [...cur.filter((x) => x.matchId !== s.matchId), s].slice(-10))), []);
  const remove = useCallback((key: string) => setSelections((cur) => cur.filter((x) => x.key !== key)), []);
  const clear = useCallback(() => setSelections([]), []);
  const loadAll = useCallback(() => setAll(true), []);

  const post = useCallback(async (url: string, payload: unknown) => {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const d = await r.json().catch(() => ({}));
    if (r.ok && url === "/api/predict/admin") { try { localStorage.setItem(SYNC_KEY, String(Date.now())); } catch {} }
    return { ok: r.ok, d };
  }, []);

  const placeBets = useCallback(
    async (kind: BetKind, bets: { legs: Selection[]; stake: number }[], label?: string) => {
      if (!user) return { ok: false as const, error: "Đăng nhập để dự đoán." };
      if (!bets.length) return { ok: false as const, error: "Chưa chọn kèo." };
      const { ok, d } = await post("/api/predict/ticket", { kind, label, bets: bets.map((b) => ({ stake: b.stake, legs: b.legs.map(({ key: _k, ...l }) => { void _k; return l; }) })) });
      if (!ok) return { ok: false as const, error: d.error ?? "Không gửi được phiếu." };
      setSelections([]);
      await refresh(all);
      return { ok: true as const, codes: (d.codes as string[]) ?? [], points: Number(d.points) };
    },
    [user, post, refresh, all],
  );

  const saveOdds = useCallback(async (id: string, o: Override) => { await post("/api/predict/admin", { action: "odds", id, data: o }); await refresh(all); }, [post, refresh, all]);
  const toggleLock = useCallback(async (id: string) => { await post("/api/predict/admin", { action: "lock", id }); await refresh(all); }, [post, refresh, all]);
  const setTicketStatus = useCallback(async (code: string, status: TicketStatus) => {
    const { ok, d } = await post("/api/predict/admin", { action: "ticket", code, status });
    await refresh(all);
    return ok ? null : (d.error as string) ?? "Lỗi";
  }, [post, refresh, all]);
  const saveMatch = useCallback(async (m: PMatch) => {
    // Cập nhật ngay trên giao diện, rồi lưu vào cơ sở dữ liệu.
    setBase((cur) => (cur.some((x) => x.id === m.id) ? cur.map((x) => (x.id === m.id ? m : x)) : [m, ...cur]));
    const { ok, d } = await post("/api/predict/admin", { action: "match_save", match: m });
    await refresh(all);
    return ok ? null : (d.error as string) ?? "Không lưu được trận.";
  }, [post, refresh, all]);
  const deleteMatch = useCallback(async (id: string) => {
    setBase((cur) => cur.filter((x) => x.id !== id));
    const { ok, d } = await post("/api/predict/admin", { action: "match_delete", id });
    await refresh(all);
    return ok ? null : (d.error as string) ?? "Không xóa được trận.";
  }, [post, refresh, all]);
  const resetMatches = useCallback(async () => {
    const { ok, d } = await post("/api/predict/admin", { action: "matches_reset" });
    await refresh(all);
    return ok ? null : (d.error as string) ?? "Không khôi phục được.";
  }, [post, refresh, all]);
  const act = useCallback(async (payload: Record<string, unknown>, fallback: string) => {
    const { ok, d } = await post("/api/predict/admin", payload);
    await refresh(all);
    return ok ? null : (d.error as string) ?? fallback;
  }, [post, refresh, all]);
  const deleteMatches = useCallback(async (ids: string[]) => {
    const set = new Set(ids);
    setBase((cur) => cur.filter((x) => !set.has(x.id)));
    return act({ action: "matches_delete", ids }, "Không xóa được.");
  }, [act]);
  const saveLeague = useCallback(async (l: LeagueInfo) => {
    setLeagueList((cur) => (cur.some((x) => x.key === l.key) ? cur.map((x) => (x.key === l.key ? l : x)) : [...cur, l]));
    return act({ action: "league_save", league: l }, "Không lưu được giải.");
  }, [act]);
  const deleteLeague = useCallback(async (key: string) => {
    setLeagueList((cur) => cur.filter((x) => x.key !== key));
    setBase((cur) => cur.filter((m) => m.leagueKey !== key));
    return act({ action: "league_delete", key }, "Không xóa được giải.");
  }, [act]);
  const resetAll = useCallback(() => act({ action: "reset_all" }, "Không khôi phục được."), [act]);
  const importBackup = useCallback((backup: { matches: unknown; leagues: unknown }) => act({ action: "import", backup }, "Không nhập được dữ liệu."), [act]);
  const setConfig = useCallback(async (c: PredictConfig) => { await post("/api/predict/admin", { action: "config", config: c }); await refresh(all); }, [post, refresh, all]);

  const value = useMemo(
    () => ({ matches, leagues, visibleLeagues, publicMatches, deleteMatches, saveLeague, deleteLeague, resetAll, importBackup, points, user, tickets, selections, config, select, remove, clear, slipOpen, setSlipOpen, placeBets, saveOdds, toggleLock, setTicketStatus, setConfig, loadAll, saveMatch, deleteMatch, resetMatches }),
    [matches, leagues, visibleLeagues, publicMatches, deleteMatches, saveLeague, deleteLeague, resetAll, importBackup, points, user, tickets, selections, config, select, remove, clear, slipOpen, placeBets, saveOdds, toggleLock, setTicketStatus, setConfig, loadAll, saveMatch, deleteMatch, resetMatches],
  );
  return <C.Provider value={value}>{children}</C.Provider>;
}
