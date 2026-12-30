"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, House, Ticket, Trophy, User } from "lucide-react";
import { usePredict } from "@/components/predict/PredictProvider";

/** Thanh điều hướng cố định dưới đáy (chỉ trên điện thoại). */
export default function BottomNav() {
  const path = usePathname();
  const { selections, setSlipOpen, user } = usePredict();
  if (path?.startsWith("/admin")) return null;
  const item = "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold";
  const on = (h: string) => (h === "/" ? path === "/" : path?.startsWith(h));
  const cls = (h: string) => `${item} ${on(h) ? "text-[#10B981]" : "text-slate-400"}`;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-[#1E293B] bg-[#0B0F19]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="flex h-16">
        <Link href="/" className={cls("/")}><House size={22} />Trang chủ</Link>
        <Link href="/fixtures" className={cls("/fixtures")}><CalendarDays size={22} />Lịch đấu</Link>
        <button onClick={() => setSlipOpen(true)} className={`${item} text-slate-400`}>
          <span className="relative"><Ticket size={22} />{selections.length > 0 && <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10B981] px-1 text-[10px] font-black text-black">{selections.length}</span>}</span>
          Vé cược{selections.length ? ` (${selections.length})` : ""}
        </button>
        <Link href="/standings" className={cls("/standings")}><Trophy size={22} />BXH</Link>
        <Link href={user ? "/profile" : "/login"} className={cls("/profile")}><User size={22} />Tài khoản</Link>
      </div>
    </nav>
  );
}
