"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { initialMatches, type PMatch } from "@/lib/predict-data";

// Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền.
export const START_POINTS = 1_250_000;
const K_POINTS = "gf-points";
const K_TICKETS = "gf-tickets";
const K_OVR = "gf-odds-overrides";
const K_CFG = "gf-predict-config";

export type Selection = { matchId: string; match: string; market: string; pick: string; odd: number; key: string };
export type TicketStatus = "running" | "paid" | "cancelled";
export type Ticket = { code: string; user?: string; selection: Selection; stake: number; payout: number; at: string; status?: TicketStatus };
export type Override = Partial<Pick<PMatch, "odds" | "hdp" | "ou">> & { locked?: string | null };
export type PredictConfig = { maxStake: number; open: boolean };
const DEFAULT_CFG: PredictConfig = { maxStake: 20_000_000, open: true };

type Ctx = {
  matches: PMatch[];
  points: number;
  tickets: Ticket[];
  selection: Selection | null;
  config: PredictConfig;
  select: (s: Selection) => void;
  clear: () => void;
  place: (stake: number) => { ok: true; code: string } | { ok: false; error: string };
  saveOdds: (id: string, o: Override) => void;
  toggleLock: (id: string) => void;
  setTicketStatus: (code: string, status: TicketStatus) => void;
  setConfig: (c: PredictConfig) => void;
};

const C = createContext<Ctx | null>(null);
export const usePredict = () => {
  const c = useContext(C);
  if (!c) throw new Error("usePredict must be inside PredictProvider");
  return c;
};

const jitter = (x: number) => Math.max(1.01, Math.round((x + (Math.random() - 0.5) * 0.1) * 100) / 100);
const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v === null ? d : (JSON.parse(v) as T);
  } catch {
    return d;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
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
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [points, setPoints] = useState(START_POINTS);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [config, setCfg] = useState<PredictConfig>(DEFAULT_CFG);
  const [selection, setSelection] = useState<Selection | null>(null);

  // Đọc dữ liệu đã lưu + đồng bộ giữa các tab (trang chủ ↔ admin) qua sự kiện storage.
  useEffect(() => {
    const load = () => {
      setPoints(read(K_POINTS, START_POINTS));
      setTickets(read<Ticket[]>(K_TICKETS, []));
      setOverrides(read<Record<string, Override>>(K_OVR, {}));
      setCfg({ ...DEFAULT_CFG, ...read<Partial<PredictConfig>>(K_CFG, {}) });
    };
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  // Mô phỏng mỗi 10 giây: phút thi đấu, đôi khi có bàn thắng, tỷ lệ nhảy (trừ trận đã được admin chỉnh).
  useEffect(() => {
    const id = setInterval(() => {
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
  }, []);

  const matches = useMemo(() => applyOverrides(base, overrides), [base, overrides]);

  const select = useCallback((s: Selection) => setSelection((cur) => (cur?.key === s.key ? null : s)), []);
  const clear = useCallback(() => setSelection(null), []);

  const place = useCallback(
    (stake: number) => {
      if (!config.open) return { ok: false as const, error: "Hệ thống đang tạm dừng nhận dự đoán." };
      if (!selection) return { ok: false as const, error: "Chưa chọn cửa dự đoán." };
      if (matches.find((m) => m.id === selection.matchId)?.locked) return { ok: false as const, error: "Trận này đang khóa kèo." };
      if (!Number.isFinite(stake) || stake <= 0) return { ok: false as const, error: "Nhập số điểm hợp lệ." };
      if (stake > config.maxStake) return { ok: false as const, error: `Tối đa ${config.maxStake.toLocaleString("en-US")} điểm mỗi phiếu.` };
      if (stake > points) return { ok: false as const, error: "Không đủ điểm." };
      const code = `#${Math.floor(1000 + Math.random() * 9000)}`;
      const t: Ticket = { code, user: "Bạn", selection, stake, payout: Math.round(stake * selection.odd), at: new Date().toISOString(), status: "running" };
      const np = points - stake;
      const nt = [t, ...tickets];
      setPoints(np);
      setTickets(nt);
      setSelection(null);
      write(K_POINTS, np);
      write(K_TICKETS, nt);
      return { ok: true as const, code };
    },
    [selection, points, tickets, config, matches],
  );

  const saveOdds = useCallback((id: string, o: Override) => {
    setOverrides((cur) => {
      const n = { ...cur, [id]: { ...cur[id], ...o } };
      write(K_OVR, n);
      return n;
    });
  }, []);

  const toggleLock = useCallback(
    (id: string) => {
      const isLocked = !!matches.find((m) => m.id === id)?.locked;
      saveOdds(id, { locked: isLocked ? null : "Khóa khẩn cấp" });
    },
    [matches, saveOdds],
  );

  const setTicketStatus = useCallback(
    (code: string, status: TicketStatus) => {
      const t = tickets.find((x) => x.code === code);
      if (!t || (t.status ?? "running") !== "running") return;
      const refund = status === "cancelled" ? t.stake : status === "paid" ? t.payout : 0;
      const nt = tickets.map((x) => (x.code === code ? { ...x, status } : x));
      const np = points + refund;
      setTickets(nt);
      setPoints(np);
      write(K_TICKETS, nt);
      write(K_POINTS, np);
    },
    [tickets, points],
  );

  const setConfig = useCallback((c: PredictConfig) => {
    setCfg(c);
    write(K_CFG, c);
  }, []);

  const value = useMemo(
    () => ({ matches, points, tickets, selection, config, select, clear, place, saveOdds, toggleLock, setTicketStatus, setConfig }),
    [matches, points, tickets, selection, config, select, clear, place, saveOdds, toggleLock, setTicketStatus, setConfig],
  );
  return <C.Provider value={value}>{children}</C.Provider>;
}
