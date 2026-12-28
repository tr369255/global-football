import Link from "next/link";
import { Suspense } from "react";
import PublicShell, { Card } from "@/components/PublicShell";
import LogoutButton from "@/components/LogoutButton";
import ChangePassword from "@/components/profile/ChangePassword";
import { getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { roleInfo } from "@/lib/roles";

async function ProfileContent() {
  const session = await getCurrentSession();
  if (!session) {
    return (
      <Card>
        <p className="text-slate-300">Bạn cần đăng nhập để xem hồ sơ.</p>
        <div className="mt-4 flex gap-3">
          <Link href="/login" className="rounded-lg bg-green-500 px-4 py-2 font-bold text-black">Đăng nhập</Link>
          <Link href="/register" className="rounded-lg border border-green-400 px-4 py-2 font-bold text-green-400">Đăng ký</Link>
        </div>
      </Card>
    );
  }
  const sql = await getDb().catch(() => null);
  const rows = sql ? await sql`SELECT full_name, username, phone, created_at, last_login FROM gf_users WHERE username = ${session.username} LIMIT 1` : [];
  const u = rows[0] as { full_name: string; username: string; phone: string; created_at: string; last_login: string | null } | undefined;
  const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "—");
  const masked = u?.phone ? u.phone.replace(/\d(?=\d{3})/g, "•") : "—";
  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <Card>
        <div className="flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-500 text-3xl font-black text-black">{(u?.full_name ?? session.username).charAt(0).toUpperCase()}</div>
          <h2 className="mt-3 text-xl font-black">{u?.full_name ?? session.username}</h2>
          <p className="text-sm text-slate-400">@{session.username}</p>
          <span className="mt-3 rounded-full border border-white/15 px-3 py-1 text-xs font-bold">{session.staffRole ? roleInfo(session.staffRole).name : "Thành viên"}</span>
          <div className="mt-5 flex gap-2">
            {session.staffRole && <Link href="/admin" className="rounded-lg bg-green-500 px-4 py-2 text-sm font-bold text-black">Vào Admin</Link>}
            <LogoutButton />
          </div>
        </div>
      </Card>
      <Card title="Thông tin tài khoản">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {[["Họ tên", u?.full_name ?? "—"], ["Tên đăng nhập", session.username], ["Số điện thoại", masked], ["Ngày tham gia", fmt(u?.created_at)], ["Đăng nhập gần nhất", fmt(u?.last_login)]].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-white/5 p-3"><dt className="text-xs text-slate-400">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-5 text-sm text-slate-400">Đội yêu thích của bạn ở trang <Link href="/favorites" className="text-green-400">Yêu thích</Link>.</p>
      </Card>
      <Card title="Đổi mật khẩu" className="lg:col-start-2">
        <ChangePassword />
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <PublicShell title="Hồ sơ thành viên">
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/5" />}>
        <ProfileContent />
      </Suspense>
    </PublicShell>
  );
}
