import Link from "next/link";
import AuthButtons from "@/components/AuthButtons";
import VisitTracker from "@/components/VisitTracker";

export const NAV = [
  { href: "/", label: "Trang chủ" },
  { href: "/live", label: "Trực tiếp" },
  { href: "/fixtures", label: "Lịch thi đấu" },
  { href: "/results", label: "Kết quả" },
  { href: "/leagues", label: "Giải đấu" },
  { href: "/standings", label: "BXH" },
  { href: "/teams", label: "Đội bóng" },
  { href: "/players", label: "Cầu thủ" },
  { href: "/statistics", label: "Thống kê" },
  { href: "/predictions", label: "Dự đoán" },
  { href: "/news", label: "Tin tức" },
];

export default function PublicShell({ active, title, subtitle, children }: { active?: string; title?: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#080d18] text-white">
      <VisitTracker />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b1220]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="text-xl font-black tracking-tight">
            <span className="text-green-400">GLOBAL</span> FOOTBALL
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/search" className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:border-green-400 hover:text-green-400">🔍 Tìm kiếm</Link>
            <Link href="/favorites" className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:border-amber-400 hover:text-amber-300">★ Yêu thích</Link>
            <Link href="/profile" className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:border-green-400 hover:text-green-400">👤 Hồ sơ</Link>
          </div>
          <AuthButtons />
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 text-sm font-semibold">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 transition ${active === n.href ? "bg-green-500 text-black" : "text-slate-300 hover:bg-white/5 hover:text-green-400"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8">
        {title && (
          <div className="mb-6">
            <h1 className="text-3xl font-black">{title}</h1>
            {subtitle && <p className="mt-1 text-slate-400">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
      <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
        © 2026 GLOBAL FOOTBALL • Dữ liệu minh họa
      </footer>
    </main>
  );
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-[#0f1729] p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
