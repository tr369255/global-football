"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import BlockRenderer from "./BlockRenderer";
import { useSite } from "./SiteConfigProvider";

/**
 * Vùng khối của các trang dùng PublicShell: Admin thêm khối “Đầu trang” (top) hoặc “Cuối trang” (bottom)
 * cho một đường dẫn (áp dụng cả trang con, ví dụ /news → /news/bai-viet).
 */
export function PathBlocks({ zone }: { zone: "top" | "bottom" }) {
  const cfg = useSite();
  const path = usePathname() || "/";
  if (path === "/" || path.startsWith("/p/")) return null;
  const keys = Object.keys(cfg.blocks).filter((k) => k !== "/" && !k.startsWith("/p/") && (path === k || path.startsWith(k + "/")));
  const blocks = keys.flatMap((k) => cfg.blocks[k]).filter((b) => (b.zone === "bottom" ? "bottom" : "top") === zone);
  if (!blocks.length) return null;
  return <div className={zone === "top" ? "mb-6 space-y-4" : "mt-8 space-y-4"}><BlockRenderer blocks={blocks} /></div>;
}

/** Chân trang của các trang con (nội dung ở Cài đặt chung › Chân trang). */
export function ShellFooter() {
  const { footer } = useSite().settings;
  return (
    <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
      {footer.links.length > 0 && (
        <nav className="mb-2 flex flex-wrap justify-center gap-x-4 gap-y-1 font-semibold text-slate-400">
          {footer.links.map((l, i) => l.href.startsWith("/") && !l.newTab
            ? <Link key={i} href={l.href} className="hover:text-[#00C853]">{l.label}</Link>
            : <a key={i} href={l.href} target="_blank" rel="noopener noreferrer" className="hover:text-[#00C853]">{l.label}</a>)}
        </nav>
      )}
      {footer.shellText}
    </footer>
  );
}

/** Trang do Admin tự tạo: /p/<slug>. */
export function CustomPageView({ slug }: { slug: string }) {
  const cfg = useSite();
  const page = cfg.customPages.find((p) => p.slug === slug);
  useEffect(() => { if (page) document.title = `${page.title} · ${cfg.settings.brand.metaTitle}`; }, [page, cfg.settings.brand.metaTitle]);
  if (!page)
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <div className="text-5xl">🧭</div>
        <h1 className="text-2xl font-black">Không tìm thấy trang</h1>
        <Link href="/" className="rounded-full bg-[#10B981] px-6 py-3 font-black text-black">Về trang chủ</Link>
      </div>
    );
  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-black">{page.title}</h1>
        {page.description && <p className="mt-1 text-slate-400">{page.description}</p>}
      </div>
      <BlockRenderer blocks={cfg.blocks[`/p/${slug}`] ?? []} />
    </>
  );
}
