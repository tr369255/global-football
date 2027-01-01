
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";

export const instant = false;

export default async function AdminPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "admin") {
    redirect("/system");
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-black tracking-wider">
              GLOBAL ADMIN
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              TRUNG TÂM QUẢN TRỊ HỆ THỐNG
            </p>
          </div>

          <span className="rounded-full bg-emerald-400/10 px-4 py-2 text-sm font-bold text-emerald-400">
            ADMIN
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <p className="text-sm font-bold tracking-widest text-cyan-400">
          ADMIN CONTROL PANEL
        </p>

        <h2 className="mt-3 text-3xl font-black">
          Xin chào, {session.username}
        </h2>

        <p className="mt-3 text-slate-400">
          Bạn đang truy cập khu vực quản trị GLOBAL SYSTEM.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Link
            href="/system"
            className="rounded-2xl border border-white/10 bg-slate-900 p-6 transition hover:border-cyan-400"
          >
            <div className="text-3xl">🌐</div>
            <h3 className="mt-5 text-xl font-bold">
              Quản lý dự án
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Theo dõi các dự án được liên kết với GLOBAL SYSTEM.
            </p>
          </Link>

          <Link
            href="/meo-than-tai"
            className="rounded-2xl border border-amber-400/30 bg-slate-900 p-6 transition hover:border-amber-400"
          >
            <div className="text-3xl">🐱</div>
            <h3 className="mt-5 text-xl font-bold">
              Mèo Thần Tài
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Mở game quay may mắn 243 ways đã liên kết với GLOBAL SYSTEM.
            </p>
          </Link>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
            <div className="text-3xl">👥</div>
            <h3 className="mt-5 text-xl font-bold">
              Quản lý người dùng
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Khu vực quản lý tài khoản và phân quyền sẽ được xây dựng tiếp.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
            <div className="text-3xl">⚙️</div>
            <h3 className="mt-5 text-xl font-bold">
              Cấu hình hệ thống
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Khu vực thiết lập và bảo mật hệ thống sẽ được bổ sung.
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Link
            href="/system"
            className="inline-block rounded-xl bg-cyan-500 px-6 py-3 font-bold text-slate-950 hover:bg-cyan-400"
          >
            ← Quay lại GLOBAL SYSTEM
          </Link>
        </div>
      </section>
    </main>
  );
}
