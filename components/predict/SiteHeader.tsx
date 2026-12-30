"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutGrid } from "lucide-react";
import AuthButtons from "@/components/AuthButtons";
import { NavLinks, isGame } from "@/components/NavProvider";
import { usePredict } from "./PredictProvider";
import { fmt } from "@/lib/predict-data";
import { BrandLogo, BrandName } from "@/components/site/Brand";

// Menu do Admin quản lý tại /admin/menu (lib/nav.ts).
export default function SiteHeader() {
  const { points, user } = usePredict();
  const [open, setOpen] = useState(false);
  const path = usePathname() || "/";
  const boxRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <header className="sticky top-0 z-40 border-b border-[#1E293B] bg-[#0B111E]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tight">
            <BrandLogo imageOnly size={32} />
            <span><BrandName /></span>
          </Link>
          {user && (
            <div title="Điểm dự đoán miễn phí, không quy đổi ra tiền" className="flex items-center gap-2 rounded-lg border border-[#1E293B] bg-[#131C2E] px-3 py-1.5 text-sm">
              <span>🪙</span>
              <span className="font-bold tabular-nums text-[#00C853]">{fmt(points)}</span><span className="text-xs text-slate-400">điểm</span>
            </div>
          )}
        </div>
        <AuthButtons />
      </div>
      <nav className="mx-auto flex max-w-7xl items-center gap-1 px-4 pb-2 text-sm font-semibold">
        <div ref={boxRef} className="relative">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 transition ${open ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-[#00C853]"}`}>
            <LayoutGrid size={16} /> Danh mục <ChevronDown size={14} className={open ? "rotate-180 transition" : "transition"} />
          </button>
          {open && (
            <div className="absolute left-0 top-full z-50 mt-1 grid w-72 grid-cols-2 gap-1 rounded-xl border border-[#1E293B] bg-[#131C2E] p-2 shadow-2xl">
              <NavLinks
                liveDot
                filter={(m) => !isGame(m.href)}
                onClick={() => setOpen(false)}
                className={(active) => `relative whitespace-nowrap rounded-md px-3 py-2 transition ${active ? "bg-[#00C853] text-black" : "text-slate-200 hover:bg-white/5 hover:text-[#00C853]"}`}
                lockedClassName="cursor-not-allowed whitespace-nowrap rounded-md px-3 py-2 text-slate-500"
              />
            </div>
          )}
        </div>
        <NavLinks
          filter={(m) => isGame(m.href)}
          className={(active) => `relative whitespace-nowrap rounded-md px-3 py-1.5 transition ${active ? "bg-[#00C853] text-black" : "text-slate-300 hover:bg-white/5 hover:text-[#00C853]"}`}
          lockedClassName="cursor-not-allowed whitespace-nowrap rounded-md px-3 py-1.5 text-slate-500"
        />
      </nav>
    </header>
  );
}
