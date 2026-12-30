import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell from "@/components/AdminShell";
import SiteCms from "@/components/admin/site/SiteCms";

export const instant = false;

// Quản lý giao diện: chỉnh toàn bộ trang (cài đặt, màu, menu, khối nội dung, bật/tắt trang, sao lưu).
// Quyền: Super Admin / Admin sửa tất cả; Editor sửa Khối nội dung; vai trò khác chỉ xem.
export default async function AdminSiteCmsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/giao-dien");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  return (
    <AdminShell active="/admin/giao-dien" username={session.username} role={session.staffRole} title="Quản lý giao diện" subtitle="Chỉnh toàn bộ trang web: thương hiệu, màu sắc, menu, khối nội dung, bật/tắt trang, sao lưu">
      <SiteCms />
    </AdminShell>
  );
}
