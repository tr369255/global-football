import Link from "next/link";
import { BadgeDollarSign, ExternalLink, LayoutDashboard, ListOrdered, MessageCircle, Receipt, Settings, ShieldCheck, Swords, TicketCheck, Users, Wallet } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";
import { can, roleInfo, type StaffRole } from "@/lib/roles";

const ITEMS = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, perm: "dashboard" },
  { href: "/admin/matches", label: "Quản lý Kèo & Trận đấu", icon: Swords, perm: "dashboard" },
  { href: "/admin/members", label: "Thành viên", icon: Users, perm: "members" },
  { href: "/admin/points", label: "Cộng / Trừ điểm", icon: BadgeDollarSign, perm: "members" },
  { href: "/admin/transactions", label: "Lịch sử giao dịch", icon: Receipt, perm: "members" },
  { href: "/admin/bets", label: "Duyệt vé cược (Đơn & Xiên)", icon: TicketCheck, perm: "members" },
  { href: "/admin/support", label: "Chăm sóc khách hàng", icon: MessageCircle, perm: "support" },
  { href: "/admin/roles", label: "Vai trò & quyền hạn", icon: ShieldCheck, perm: "dashboard" },
  { href: "/admin/menu", label: "Quản lý menu", icon: ListOrdered, perm: "dashboard" },
  { href: "/admin/system", label: "Cấu hình hệ thống", icon: Settings, perm: "dashboard" },
];
// Mục bổ sung đã có sẵn (chỉ hiện với vai trò có quyền).
const MORE = [{ href: "/admin/wallet", label: "GLOBAL WALLET", icon: Wallet, perm: "wallet" }];

/** Khung Admin bố cục máy tính: sidebar cố định bên trái, vùng làm việc rộng bên phải (tối đa 1600px). */
export default function AdminShell({ active, username, role, title, subtitle, actions, children }: {
  active: string; username: string; role: StaffRole; title: string; subtitle: string; actions?: React.ReactNode; children: React.ReactNode;
}) {
  const info = roleInfo(role);
  return (
    <div className="gf-admin min-h-screen bg-[#070d1a] text-slate-100">
      <div className="mx-auto flex w-full max-w-[1600px]">
        <aside className="sticky top-0 flex h-screen w-[260px] shrink-0 flex-col border-r border-white/10 bg-[#0b1324]">
          <div className="flex items-center gap-3 px-5 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-sky-500 text-lg font-black text-black">G</div>
            <div className="leading-tight"><div className="font-black tracking-wide"><span className="text-emerald-400">GLOBAL</span> FOOTBALL</div><div className="text-xs text-slate-400">Bảng điều khiển quản trị</div></div>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
            {ITEMS.filter((i) => can(role, i.perm)).map((i) => {
              const on = active === i.href;
              const Icon = i.icon;
              return (
                <Link key={i.href} href={i.href} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${on ? "bg-emerald-500 text-black shadow-[0_6px_20px_rgba(16,185,129,.25)]" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
                  <Icon size={18} className="shrink-0" />{i.label}
                </Link>
              );
            })}
            <div className="!mt-4 space-y-1 border-t border-white/10 pt-3">
              {MORE.filter((i) => can(role, i.perm)).map((i) => {
                const Icon = i.icon;
                return <Link key={i.href} href={i.href} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold ${active === i.href ? "bg-emerald-500 text-black" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}><Icon size={16} />{i.label}</Link>;
              })}
              <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-white"><ExternalLink size={16} />Xem trang web ↗</a>
            </div>
          </nav>
          <div className="flex items-center gap-3 border-t border-white/10 px-5 py-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 font-black text-black">{username.charAt(0).toUpperCase()}</div>
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{username}</div><div className="text-xs text-slate-400">{info.name}</div></div>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-white/10 bg-[#070d1a]/95 px-7 py-3 backdrop-blur">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-black text-white">{title}</h1>
              <p className="truncate text-sm text-slate-400">{subtitle}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {actions}
              <span className={`rounded-md border px-2 py-1 text-xs font-bold ${info.color}`}>{info.name}</span>
              <LogoutButton to="/admin/login" />
            </div>
          </header>
          <main className="px-7 py-6">{children}</main>
        </div>
      </div>
    </div>
  );
}

export function Panel({ title, subtitle, children, className = "", right }: { title: string; subtitle?: string; children: React.ReactNode; className?: string; right?: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-[#0f1a2e] p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="font-bold text-white">{title}</h2>{subtitle && <p className="text-sm text-slate-400">{subtitle}</p>}</div>
        {right}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
