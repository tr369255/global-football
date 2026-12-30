import SiteHeader from "@/components/predict/SiteHeader";
import LiveTicker from "@/components/predict/LiveTicker";
import VisitTracker from "@/components/VisitTracker";
import { PathBlocks, ShellFooter } from "@/components/site/PathBlocks";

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
  { href: "/baccarat", label: "Baccarat" },
  { href: "/quay-hu", label: "Nổ Hũ" },
  { href: "/ban-ca", label: "Bắn Cá" },
  { href: "/news", label: "Tin tức" },
];

export default function PublicShell({ title, subtitle, children }: { active?: string; title?: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#0B111E] text-white">
      <VisitTracker />
      <SiteHeader />
      <LiveTicker />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <PathBlocks zone="top" />
        {title && (
          <div className="mb-6">
            <h1 className="text-3xl font-black">{title}</h1>
            {subtitle && <p className="mt-1 text-slate-400">{subtitle}</p>}
          </div>
        )}
        {children}
        <PathBlocks zone="bottom" />
      </div>
      <ShellFooter />
    </main>
  );
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-[#131C2E] p-5 ${className}`}>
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
