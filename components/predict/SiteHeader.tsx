"use client";

import Link from "next/link";
import AuthButtons from "@/components/AuthButtons";
import { NavLinks } from "@/components/NavProvider";
import { usePredict } from "./PredictProvider";
import { fmt } from "@/lib/predict-data";

// Menu do Admin quản lý tại /admin/menu (lib/nav.ts).
export default function SiteHeader() {
  const { points, user } = usePredict();
  return (
    <header className="sticky top-0 z-40 border-b border-[#1E293B] bg-[#0B111E]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-xl font-black tracking-tight">
            <span className="text-[#00C853]">GLOBAL</span> FOOTBALL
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
      <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 text-sm font-semibold">
        <NavLinks
          liveDot
          className={(active) => `relative whitespace-nowrap rounded-md px-3 py-1.5 transition ${active ? "bg-[#00C853] text-black" : "text-slate-300 hover:bg-white/5 hover:text-[#00C853]"}`}
          lockedClassName="cursor-not-allowed whitespace-nowrap rounded-md px-3 py-1.5 text-slate-500"
        />
      </nav>
    </header>
  );
}
