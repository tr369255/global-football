import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell from "@/components/AdminShell";
import MatchesClient from "@/components/admin/MatchesClient";

export const instant = false;

export default async function AdminMatchesPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/matches");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  const canSettle = session.staffRole === "super_admin" || session.staffRole === "admin";
  return (
    <AdminShell active="/admin/matches" username={session.username} role={session.staffRole} title="Quản lý Kèo & Trận đấu" subtitle="Chỉnh sửa trực tiếp tỷ lệ 1X2 • HDP • Tài/Xỉu • phạt góc & thẻ • khóa kèo • chốt trả thưởng">
      <MatchesClient canSettle={canSettle} />
    </AdminShell>
  );
}
