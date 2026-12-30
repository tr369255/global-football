"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Coins, Dice5, Fish, Gamepad2, House, Newspaper, Radio, Search, Star, Target, Ticket, Trophy, User, Wallet, type LucideIcon } from "lucide-react";
import { usePredict } from "@/components/predict/PredictProvider";
import { useSite } from "@/components/site/SiteConfigProvider";

const ICONS: Record<string, LucideIcon> = { House, CalendarDays, Ticket, Trophy, User, Radio, Newspaper, Gamepad2, Wallet, Star, Search, Coins, Dice5, Fish, BarChart3, Target };

/** Biểu tượng: tên lucide trong danh sách, hoặc emoji do Admin nhập. */
export function NavIcon({ name, size = 22 }: { name: string; size?: number }) {
  const I = ICONS[name];
  if (I) return <I size={size} />;
  return <span className="text-xl leading-none" style={{ fontSize: size - 2 }}>{name || "•"}</span>;
}

/** Thanh điều hướng cố định dưới đáy (chỉ trên điện thoại) – các mục do Admin cấu hình. */
export default function BottomNav() {
  const path = usePathname();
  const { selections, setSlipOpen, user } = usePredict();
  const bn = useSite().settings.bottomNav;
  if (path?.startsWith("/admin") || !bn.enabled) return null;
  const item = "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold";
  const on = (h: string) => (h === "/" ? path === "/" : path?.startsWith(h));
  const cls = (h: string) => `${item} ${on(h) ? "text-[#10B981]" : "text-slate-400"}`;
  const items = bn.items.filter((i) => !i.hidden);
  if (!items.length) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-[#1E293B] bg-[#0B0F19]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="flex h-16">
        {items.map((it) => {
          if (it.kind === "slip")
            return (
              <button key={it.id} onClick={() => setSlipOpen(true)} className={`${item} text-slate-400`}>
                <span className="relative"><NavIcon name={it.icon} />{selections.length > 0 && <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10B981] px-1 text-[10px] font-black text-black">{selections.length}</span>}</span>
                {it.label}{selections.length ? ` (${selections.length})` : ""}
              </button>
            );
          if (it.kind === "account")
            return <Link key={it.id} href={user ? "/profile" : "/login"} className={cls("/profile")}><NavIcon name={it.icon} />{it.label}</Link>;
          if (/^https?:/i.test(it.href))
            return <a key={it.id} href={it.href} target="_blank" rel="noopener noreferrer" className={`${item} text-slate-400`}><NavIcon name={it.icon} />{it.label}</a>;
          return <Link key={it.id} href={it.href} className={cls(it.href)}><NavIcon name={it.icon} />{it.label}</Link>;
        })}
      </div>
    </nav>
  );
}
