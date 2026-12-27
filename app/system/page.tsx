
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export const instant = false;

const projects = [
  {
    name: "GLOBAL FOOTBALL",
    description: "Hệ thống tin tức, tỷ số và dữ liệu bóng đá quốc tế.",
    category: "THỂ THAO",
    icon: "⚽",
    status: "Đang xây dựng",
    href: "/",
    connected: true,
  },
  {
    name: "LIVESCORE & TIN TỨC",
    description: "Tỷ số trực tuyến, thống kê trận đấu và tin tức bóng đá.",
    category: "THỂ THAO",
    icon: "📊",
    status: "Đã kết nối",
    href: "/bongda",
    connected: true,
  },
  {
    name: "GLOBAL TOOLS",
    description: "Không gian công cụ AI và tiện ích sáng tạo.",
    category: "CÔNG NGHỆ AI",
    icon: "🤖",
    status: "Chờ kết nối",
    href: "",
    connected: false,
  },
  {
    name: "CHINA JAPAN ORDER",
    description: "Hệ thống đặt hàng và quản lý đơn hàng quốc tế.",
    category: "THƯƠNG MẠI",
    icon: "📦",
    status: "Chờ kết nối",
    href: "",
    connected: false,
  },
];

export default async function SystemPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-black tracking-wider">
              GLOBAL SYSTEM
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              TRUNG TÂM QUẢN LÝ CÁC DỰ ÁN
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs text-slate-400">Tài khoản đang đăng nhập</p>
            <p className="font-semibold text-cyan-400">
              {session.username}
            </p>
            <div className="mt-2 flex justify-end gap-2">
              <Link href="/" className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10">
                Trang chủ
              </Link>
              <Link href="/bongda" className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10">
                Livescore
              </Link>
              {session.role === "admin" && (
                <Link href="/admin" className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400">
                  Admin
                </Link>
              )}
              <LogoutButton />
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-10">
          <p className="text-sm font-bold tracking-widest text-cyan-400">
            PROJECT MANAGEMENT
          </p>
          <h2 className="mt-3 text-3xl font-black md:text-4xl">
            Trung tâm điều hành
          </h2>
          <p className="mt-3 max-w-2xl text-slate-400">
            Quản lý và kết nối nhiều dự án trong cùng một hệ thống GLOBAL.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Tổng số dự án</p>
            <p className="mt-2 text-3xl font-black">{String(projects.length).padStart(2, "0")}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Đã kết nối</p>
            <p className="mt-2 text-3xl font-black text-emerald-400">{String(projects.filter((p) => p.connected).length).padStart(2, "0")}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Chờ kết nối</p>
            <p className="mt-2 text-3xl font-black text-amber-400">{String(projects.filter((p) => !p.connected).length).padStart(2, "0")}</p>
          </div>
        </div>

        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-xl font-bold">Danh sách dự án</h3>
          <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-400">
            GLOBAL PROJECTS
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <article
              key={project.name}
              className="rounded-2xl border border-white/10 bg-slate-900 p-6 transition hover:border-cyan-400/50"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-800 text-3xl">
                  {project.icon}
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    project.connected
                      ? "bg-emerald-400/10 text-emerald-400"
                      : "bg-amber-400/10 text-amber-400"
                  }`}
                >
                  {project.status}
                </span>
              </div>

              <p className="mt-6 text-xs font-bold tracking-widest text-cyan-400">
                {project.category}
              </p>

              <h4 className="mt-2 text-xl font-black">
                {project.name}
              </h4>

              <p className="mt-3 min-h-12 text-sm leading-6 text-slate-400">
                {project.description}
              </p>

              {project.connected ? (
                <Link
                  href={project.href}
                  className="mt-6 block rounded-xl bg-cyan-500 px-4 py-3 text-center font-bold text-slate-950 transition hover:bg-cyan-400"
                >
                  Mở dự án →
                </Link>
              ) : (
                <div className="mt-6 rounded-xl border border-dashed border-slate-700 px-4 py-3 text-center text-sm text-slate-500">
                  Chưa cấu hình địa chỉ kết nối
                </div>
              )}
            </article>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-6">
          <h3 className="font-bold text-cyan-400">
            Định hướng GLOBAL SYSTEM
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Đây là trung tâm quản lý chung. Mỗi dự án vẫn giữ mã nguồn,
            dữ liệu và chức năng riêng. Các địa chỉ kết nối sẽ được cấu hình
            khi hoàn thiện việc liên kết từng dự án.
          </p>
        </div>
      </section>
    </main>
  );
}
