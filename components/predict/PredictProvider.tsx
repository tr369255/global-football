"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { initialMatches, type PMatch } from "@/lib/predict-data";

// Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền.
export const START_POINTS = 0; // Tài khoản mới bắt đầu 0 điểm; Admin cộng điểm thủ công.

export type Selection = { matchId: string; match: string; market: string; pick: string; odd: number; key: string };
export type BetKind = "single" | "acca" | "system";
export type TicketStatus = "running" | "paid" | "cancelled";
export type Ticket = { code: string; user?: string; selection: Selection; stake: number; payout: number; at: string; status?: TicketStatus };
export type Override = Partial<Pick<PMatch, "odds" | "hdp" | "ou">> & { locked?: string | null };
export type PredictConfig = { maxStake: number; open: boolean };
const DEFAULT_CFG: PredictConfig = { maxStake: 20_000_000, open: true };

type Ctx = {
  matches: PMatch[];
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
};

const C = createContext<Ctx | null>(null);
export const usePredict = () => {
  const c = useContext(C);
  if (!c) throw new Error("usePredict must be inside PredictProvider");
  return c;
};

const jitter = (x: number) => Math.max(1.01, Math.round((x + (Math.random() - 0.5) * 0.1) * 100) / 100);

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
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [points, setPoints] = useState(0);
  const [user, setUser] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [config, setCfg] = useState<PredictConfig>(DEFAULT_CFG);
  const [selections, setSelections] = useState<Selection[]>([]);
  const [slipOpen, setSlipOpen] = useState(false);
  const [all, setAll] = useState(false);

  // Dữ liệu dùng chung lưu trong cơ sở dữ liệu; tải lại mỗi 10 giây để mọi người thấy thay đổi của admin.
  const refresh = useCallback(async (wantAll: boolean) => {
    try {
      const r = await fetch(`/api/predict${wantAll ? "?all=1" : ""}`, { cache: "no-store" });
      const d = await r.json();
      setOverrides(d.overrides ?? {});
      setCfg({ ...DEFAULT_CFG, ...d.config });
      setUser(d.me?.username ?? null);
      setPoints(d.me?.points ?? 0);
      setTickets(d.tickets ?? []);
    } catch {}
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh(all);
    const id = setInterval(() => {
      refresh(all);
      setBase((ms) =>
        ms.map((m) => {
          if (m.status !== "live") return m;
          const minute = Math.min(90, (m.minute ?? 0) + 1);
          const score: [number, number] = [...m.score];
          if (Math.random() < 0.04) score[Math.random() < 0.5 ? 0 : 1]++;
          return {
            ...m,
            minute,
            score,
            odds: { home: jitter(m.odds.home), draw: jitter(m.odds.draw), away: jitter(m.odds.away) },
            hdp: { ...m.hdp, home: jitter(m.hdp.home), away: jitter(m.hdp.away) },
            ou: { ...m.ou, over: jitter(m.ou.over), under: jitter(m.ou.under) },
          };
        }),
      );
    }, 10_000);
    return () => clearInterval(id);
  }, [all, refresh]);

  const matches = useMemo(() => applyOverrides(base, overrides), [base, overrides]);
  // Chọn kèo: bấm lại để bỏ; chọn kèo khác cùng trận thì thay bằng kèo mới nhất.
  const select = useCallback((s: Selection) => setSelections((cur) => (cur.some((x) => x.key === s.key) ? cur.filter((x) => x.key !== s.key) : [...cur.filter((x) => x.matchId !== s.matchId), s].slice(-10))), []);
  const remove = useCallback((key: string) => setSelections((cur) => cur.filter((x) => x.key !== key)), []);
  const clear = useCallback(() => setSelections([]), []);
  const loadAll = useCallback(() => setAll(true), []);

  const post = useCallback(async (url: string, payload: unknown) => {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const d = await r.json().catch(() => ({}));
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
  const setConfig = useCallback(async (c: PredictConfig) => { await post("/api/predict/admin", { action: "config", config: c }); await refresh(all); }, [post, refresh, all]);

  const value = useMemo(
    () => ({ matches, points, user, tickets, selections, config, select, remove, clear, slipOpen, setSlipOpen, placeBets, saveOdds, toggleLock, setTicketStatus, setConfig, loadAll }),
    [matches, points, user, tickets, selections, config, select, remove, clear, slipOpen, placeBets, saveOdds, toggleLock, setTicketStatus, setConfig, loadAll],
  );
  return <C.Provider value={value}>{children}</C.Provider>;
}
