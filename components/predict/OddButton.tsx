"use client";

import { usePredict, type Selection } from "./PredictProvider";
import { odd } from "@/lib/predict-data";

export default function OddButton({ sel, label, disabled, compact }: { sel: Omit<Selection, "key">; label: string; disabled?: boolean; compact?: boolean }) {
  const { selections, select } = usePredict();
  const key = `${sel.matchId}|${sel.market}|${sel.pick}`;
  const active = selections.some((x) => x.key === key);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => select({ ...sel, key })}
      className={`flex flex-1 items-center justify-between gap-1 rounded-md border tabular-nums transition ${compact ? "px-1.5 py-1 text-[11px]" : "px-2 py-1.5 text-xs"} ${
        active ? "border-[#10B981] bg-[#10B981] font-bold text-black" : "border-[#1E293B] bg-[#0B111E] text-slate-300 hover:border-[#00C853]/60"
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      <span className={active ? "text-black/70" : "text-slate-500"}>{label}</span>
      <span className="font-bold">{odd(sel.odd)}</span>
    </button>
  );
}
