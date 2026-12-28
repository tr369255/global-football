import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell, { Panel } from "@/components/AdminShell";
import ConfigPanel from "@/components/admin/ConfigPanel";
import { projects } from "@/lib/system-projects";

export const instant = false;

export default async function AdminSystemPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/system");
  if (!session.staffRole) redirect("/admin/login?denied=1");

  return (
    <AdminShell active="/admin/system" username={session.username} role={session.staffRole} title="Cấu hình hệ thống" subtitle="Cấu hình dự đoán điểm ảo • GLOBAL SYSTEM">
        <Panel title="Cấu hình dự đoán" subtitle="Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền" className="mb-8">
          <ConfigPanel canEdit={session.staffRole === "super_admin" || session.staffRole === "admin"} />
        </Panel>
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#111a2e] p-5">
            <p className="text-sm text-slate-400">Tổng số dự án</p>
            <p className="mt-2 text-3xl font-black">{String(projects.length).padStart(2, "0")}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111a2e] p-5">
            <p className="text-sm text-slate-400">Đã kết nối</p>
            <p className="mt-2 text-3xl font-black text-emerald-400">{String(projects.filter((p) => p.connected).length).padStart(2, "0")}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111a2e] p-5">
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
              className="rounded-2xl border border-white/10 bg-[#111a2e] p-6 transition hover:border-cyan-400/50"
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
    </AdminShell>
  );
}
