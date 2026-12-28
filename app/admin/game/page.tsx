import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell from "@/components/AdminShell";
import PredictAdmin from "@/components/predict/PredictAdmin";

export const instant = false;

export default async function AdminGamePage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/game");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  return (
    <AdminShell active="/admin/matches" username={session.username} role={session.staffRole} title="Giải đấu & dữ liệu trận" subtitle="Thêm/sửa/xóa giải, xóa trận, kèo phụ chi tiết, sao lưu / khôi phục">
      <PredictAdmin isSuper={session.staffRole === "super_admin"} embedded />
    </AdminShell>
  );
}
