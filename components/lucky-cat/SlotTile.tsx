"use client";
import type { SymbolId } from "@/lib/lucky-cat/slot-engine";

export default function SlotTile({ symbol }: { symbol: SymbolId; glow?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={`tile-img tile-${symbol}`} src={`/lucky/sym/${symbol}.png`} alt="" draggable={false} />
  );
}
