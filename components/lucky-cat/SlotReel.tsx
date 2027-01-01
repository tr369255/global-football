"use client";
import { useEffect, useRef, useState } from "react";
import { createSeededRandom, pickFillerSymbol, type SymbolId } from "@/lib/lucky-cat/slot-engine";
import SlotTile from "./SlotTile";

export interface SpinSignal { id: number; }
export const FILLER_CELLS = 14;
const STRIP_CELLS = FILLER_CELLS + 3;
const LAND_OFFSET = -(FILLER_CELLS / STRIP_CELLS) * 100;

export function formatCoins(value: number): string {
  return new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}
export function formatMultiplier(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

export function Reel({ symbols, spin, duration, winMask, reelIndex }: {
  symbols: SymbolId[];
  spin: SpinSignal | null;
  duration: number;
  winMask: Set<string>;
  reelIndex: number;
}) {
  const [cells, setCells] = useState<SymbolId[]>(() => { const r=createSeededRandom(9000+reelIndex*131); return [...Array.from({length:FILLER_CELLS},()=>pickFillerSymbol(r)),...symbols]; });
  const [offset, setOffset] = useState(LAND_OFFSET);
  const [phase, setPhase] = useState<"idle" | "reset" | "spin" | "land">("idle");
  const lastSpin = useRef(0);

  useEffect(() => {
    if (!spin || spin.id === lastSpin.current) return;
    lastSpin.current = spin.id;
    const filler = Array.from({ length: FILLER_CELLS }, () => pickFillerSymbol(Math.random));
    setCells([...filler, ...symbols]);
    setPhase("reset");
    setOffset(0);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setPhase("spin");
        setOffset(LAND_OFFSET);
      });
    });
    const timer = window.setTimeout(() => setPhase("land"), duration + 170);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [spin, symbols, duration]);

  return (
    <div className="reel-col">
      <div
        className={`reel-strip${phase === "spin" ? " is-spinning" : ""}`}
        style={{
          height: `${(STRIP_CELLS / 3) * 100}%`,
          transform: `translateY(${offset}%)`,
          transitionDuration: `${duration}ms`,
        }}
        onTransitionEnd={() => { if (phase === "spin") setPhase("land"); }}
      >
        {cells.map((symbol, index) => {
          const row = index - FILLER_CELLS;
          const isFinal = row >= 0 && row < 3;
          const won = isFinal && winMask.has(`${reelIndex}-${row}`);
          return (
            <div key={index} className={`reel-cell${won ? " win-cell" : ""}`} style={{ height: `${100 / STRIP_CELLS}%` }}>
              <SlotTile symbol={symbol} glow={won} />
            </div>
          );
        })}
      </div>
      {phase === "spin" && <div className="reel-blur" />}
    </div>
  );
}

export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);
  useEffect(() => {
    const from = fromRef.current;
    if (from === value) return;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 620);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(from + (value - from) * eased);
      if (t < 1) raf = requestAnimationFrame(step);
      else fromRef.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{formatCoins(shown)}</>;
}
