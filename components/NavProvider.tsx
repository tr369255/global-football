"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { FALLBACK_NAV, lockedFor, type NavItem } from "@/lib/nav";
import { useSite } from "@/components/site/SiteConfigProvider";
import { closedPageFor } from "@/lib/site-config";
import { SITE_PAGES } from "@/lib/site-registry";

const NavCtx = createContext<NavItem[]>(FALLBACK_NAV);
export const useNav = () => useContext(NavCtx);

/** Tải menu do Admin cấu hình (thêm / gỡ / khóa) và chặn trang đang bị khóa. */
export default function NavProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<NavItem[]>(FALLBACK_NAV);
  const path = usePathname() || "/";

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/nav", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => alive && Array.isArray(d.items) && setItems(d.items))
        .catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [path]);

  return <NavCtx.Provider value={items}>{children}</NavCtx.Provider>;
}

/** Thay nội dung trang bằng thông báo khi mục menu chứa trang này đang bị Admin khóa. */
export function NavGate({ children }: { children: React.ReactNode }) {
  const items = useNav();
  const cfg = useSite();
  const path = usePathname() || "/";
  // Trang bị tắt ở Admin › Quản lý giao diện › Trang & module (khu /admin không bao giờ bị khóa)
  const closed = path.startsWith("/admin") ? null : closedPageFor(path, cfg);
  if (closed) {
    const label = SITE_PAGES.find((p) => p.path === closed.label)?.label ?? items.find((i) => i.href === closed.label)?.label ?? closed.label;
    return (
      <main className="flex min-h-[70vh] flex-1 flex-col items-center justify-center gap-4 bg-[#0B111E] px-6 text-center text-white">
        <div className="text-5xl">🚧</div>
        <h1 className="text-2xl font-black">“{label}” đang tạm đóng</h1>
        <p className="max-w-md text-slate-400">{closed.message || "Chúng tôi đang bảo trì hoặc tạm ngưng mục này. Vui lòng quay lại sau."}</p>
        <Link href="/" className="rounded-full bg-[#10B981] px-6 py-3 font-black text-black">Về trang chủ</Link>
      </main>
    );
  }
  const locked = path.startsWith("/admin") ? null : lockedFor(path, items);
  if (!locked) return <>{children}</>;
  return (
    <main className="flex min-h-[70vh] flex-1 flex-col items-center justify-center gap-4 bg-[#0B111E] px-6 text-center text-white">
      <div className="text-5xl">🔒</div>
      <h1 className="text-2xl font-black">Mục “{locked.label}” đang tạm khóa</h1>
      <p className="max-w-md text-slate-400">Quản trị viên đang bảo trì hoặc tạm ngưng mục này. Vui lòng quay lại sau.</p>
      <Link href="/" className="rounded-full bg-[#10B981] px-6 py-3 font-black text-black">Về trang chủ</Link>
    </main>
  );
}

/** Danh sách mục menu cho header (bỏ mục ẩn). */
/** Ba mục trò chơi luôn hiện riêng ngoài thanh menu; các mục còn lại gom vào 1 mục "Danh mục". */
export const GAME_HREFS = ["/baccarat", "/ban-ca", "/quay-hu"];
export const isGame = (href: string) => GAME_HREFS.includes(href);

export function NavLinks({ className, lockedClassName, onClick, liveDot, filter }: { className: (active: boolean) => string; lockedClassName: string; onClick?: () => void; liveDot?: boolean; filter?: (m: NavItem) => boolean }) {
  const items = useNav().filter((m) => (filter ? filter(m) : true));
  const path = usePathname() || "/";
  return (
    <>
      {items.map((m) => {
        const active = m.href === "/" ? path === "/" : path.startsWith(m.href);
        if (m.locked)
          return (
            <span key={m.id} className={lockedClassName} title="Đang tạm khóa">
              🔒 {m.icon && <span className="mr-1">{m.icon}</span>}{m.label}
            </span>
          );
        const external = m.href.startsWith("http");
        return external || m.newTab ? (
          <a key={m.id} href={m.href} target="_blank" rel="noopener noreferrer" className={className(false)} onClick={onClick}>
            {m.icon && <span className="mr-1.5">{m.icon}</span>}{m.label}
          </a>
        ) : (
          <Link key={m.id} href={m.href} className={className(active)} onClick={onClick}>
            {m.icon && <span className="mr-1.5">{m.icon}</span>}{m.label}
            {liveDot && m.href === "/live" && <span className="absolute right-0.5 top-1 h-2 w-2 animate-pulse rounded-full bg-[#EF4444]" />}
          </Link>
        );
      })}
    </>
  );
}
