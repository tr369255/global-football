import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell from "@/components/AdminShell";
import MenuManager from "@/components/admin/MenuManager";

export const instant = false;

export default async function AdminMenuPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/menu");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  const canEdit = session.staffRole === "super_admin" || session.staffRole === "admin";
  return (
    <AdminShell active="/admin/menu" username={session.username} role={session.staffRole} title="Quản lý menu" subtitle="Thêm mục tùy ý, gỡ mục, khóa / mở, ẩn / hiện và sắp xếp menu trang web">
      <MenuManager canEdit={canEdit} />
    </AdminShell>
  );
}
