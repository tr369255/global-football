"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { initialMatches, type PMatch } from "@/lib/predict-data";

// Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền.
export const START_POINTS = 1_250_000;
const K_POINTS = "gf-points";
const K_TICKETS = "gf-tickets";

export type Selection = { matchId: string; match: string; market: string; pick: string; odd: number; key: string };
export type Ticket = { code: string; selection: Selection; stake: number; payout: number; at: string };

type Ctx = {
  matches: PMatch[];
  points: number;
  tickets: Ticket[];
  selection: Selection | null;
  select: (s: Selection) => void;
  clear: () => void;
  place: (stake: number) => { ok: true; code: string } | { ok: false; error: string };
};

const C = createContext<Ctx | null>(null);
export const usePredict = () => {
  const c = useContext(C);
  if (!c) throw new Error("usePredict must be inside PredictProvider");
  return c;
};

const jitter = (x: number) => Math.max(1.01, Math.round((x + (Math.random() - 0.5) * 0.1) * 100) / 100);

export default function PredictProvider({ children }: { children: React.ReactNode }) {
  const [matches, setMatches] = useState<PMatch[]>(initialMatches);
  const [points, setPoints] = useState(START_POINTS);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selection, setSelection] = useState<Selection | null>(null);

  useEffect(() => {
    try {
      const p = localStorage.getItem(K_POINTS);
      const t = localStorage.getItem(K_TICKETS);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (p !== null) setPoints(Number(p));
      if (t) setTickets(JSON.parse(t));
    } catch {}
  }, []);

  // Cập nhật mô phỏng mỗi 10 giây: phút thi đấu, đôi khi có bàn thắng, tỷ lệ nhảy.
  useEffect(() => {
    const id = setInterval(() => {
      setMatches((ms) =>
        ms.map((m) => {
          if (m.status !== "live") return m;
          const minute = Math.min(90, (m.minute ?? 0) + 1);
          const score: [number, number] = [...m.score];
          if (Math.random() < 0.04) score[Math.random() < 0.5 ? 0 : 1]++;
          if (m.locked) return { ...m, minute, score };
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

  const select = useCallback((s: Selection) => setSelection((cur) => (cur?.key === s.key ? null : s)), []);
  const clear = useCallback(() => setSelection(null), []);

  const place = useCallback(
    (stake: number) => {
      if (!selection) return { ok: false as const, error: "Chưa chọn cửa dự đoán." };
      if (!Number.isFinite(stake) || stake <= 0) return { ok: false as const, error: "Nhập số điểm hợp lệ." };
      if (stake > points) return { ok: false as const, error: "Không đủ điểm." };
      const code = `#${Math.floor(1000 + Math.random() * 9000)}`;
      const t: Ticket = { code, selection, stake, payout: Math.round(stake * selection.odd), at: new Date().toISOString() };
      const np = points - stake;
      const nt = [t, ...tickets];
      setPoints(np);
      setTickets(nt);
      setSelection(null);
      try {
        localStorage.setItem(K_POINTS, String(np));
        localStorage.setItem(K_TICKETS, JSON.stringify(nt));
      } catch {}
      return { ok: true as const, code };
    },
    [selection, points, tickets],
  );

  const value = useMemo(() => ({ matches, points, tickets, selection, select, clear, place }), [matches, points, tickets, selection, select, clear, place]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
