import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import { ViewToggles } from "@/components/UiPrefs";
import { can, roleInfo, type StaffRole } from "@/lib/roles";

const ITEMS = [
  { href: "/admin", label: "Tổng quan", icon: "🏠", perm: "dashboard" },
  { href: "/admin/game", label: "Trận đấu & Kèo", icon: "🎯", perm: "dashboard" },
  { href: "/admin/members", label: "Thành viên", icon: "👥", perm: "members" },
  { href: "/admin/points", label: "Cộng / Trừ điểm", icon: "💰", perm: "members" },
  { href: "/admin/transactions", label: "Lịch sử giao dịch", icon: "🧾", perm: "members" },
  { href: "/admin/bets", label: "Lịch sử đặt cược", icon: "🎟", perm: "members" },
  { href: "/admin/wallet", label: "GLOBAL WALLET", icon: "👛", perm: "wallet" },
  { href: "/admin/roles", label: "Vai trò & quyền", icon: "🛡", perm: "dashboard" },
  { href: "/admin/system", label: "Hệ thống", icon: "🌐", perm: "dashboard" },
];
const SITE = [
  { href: "/live", label: "Tỷ số trực tiếp", icon: "⚡" },
  { href: "/leagues", label: "Giải đấu", icon: "🏆" },
  { href: "/news", label: "Tin tức", icon: "📰" },
  { href: "/statistics", label: "Thống kê", icon: "📊" },
];

export default function AdminShell({ active, username, role, title, subtitle, actions, children }: {
  active: string; username: string; role: StaffRole; title: string; subtitle: string; actions?: React.ReactNode; children: React.ReactNode;
}) {
  const info = roleInfo(role);
  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 lg:flex">
      <aside className="border-b border-white/10 bg-[#0f172a] lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-black">G</div>
          <div><div className="font-black">GLOBAL</div><div className="text-xs text-slate-400">Football Admin</div></div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible">
          {ITEMS.filter((i) => can(role, i.perm)).map((i) => (
            <Link key={i.href} href={i.href} className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold ${active === i.href ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/5"}`}>
              <span>{i.icon}</span>{i.label}
            </Link>
          ))}
          <div className="my-2 hidden border-t border-white/10 lg:block" />
          <p className="hidden px-3 text-xs uppercase tracking-wider text-slate-500 lg:block">Website</p>
          {SITE.map((i) => (
            <Link key={i.href} href={i.href} className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm text-slate-400 hover:bg-white/5 hover:text-white">
              <span>{i.icon}</span>{i.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 border-t border-white/10 px-5 py-4 lg:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-500 font-black text-black">{username.charAt(0)}</div>
          <div className="min-w-0"><div className="truncate text-sm font-bold">{username}</div><div className="text-xs text-slate-400">{info.name}</div></div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
          <form action="/search" className="w-full max-w-sm">
            <input name="q" placeholder="Tìm cầu thủ, đội bóng, tin tức..." className="w-full rounded-lg border border-white/10 bg-[#0f172a] px-4 py-2 text-sm outline-none focus:border-blue-500" />
          </form>
          <div className="flex items-center gap-3">
            <ViewToggles />
            <span className={`hidden rounded-md border px-2 py-1 text-xs font-bold sm:inline ${info.color}`}>{info.name}</span>
            <LogoutButton />
          </div>
        </header>
        <main className="p-5 lg:p-7">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div><h1 className="text-3xl font-black">{title}</h1><p className="mt-1 text-slate-400">{subtitle}</p></div>
            {actions}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function Panel({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-[#111a2e] p-5 ${className}`}>
      <h2 className="font-bold">{title}</h2>
      {subtitle && <p className="text-sm text-slate-400">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
