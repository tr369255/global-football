import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell from "@/components/AdminShell";
import BetsClient from "@/components/admin/BetsClient";
import { can } from "@/lib/roles";

export const instant = false;

export default async function BetsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/bets");
  if (!session.staffRole) redirect("/admin/login?denied=1");
  if (!can(session.staffRole, "members")) redirect("/admin");
  return (
    <AdminShell active="/admin/bets" username={session.username} role={session.staffRole} title="Duyệt vé cược (Đơn & Xiên)" subtitle="Vé mới hiện ngay theo thời gian thực • đối chiếu từng chân xiên • trả thưởng / hủy hoàn điểm">
      <BetsClient />
    </AdminShell>
  );
}
