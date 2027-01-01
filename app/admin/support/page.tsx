import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { can } from "@/lib/roles";
import AdminShell from "@/components/AdminShell";
import SupportInbox from "./SupportInbox";

export const instant = false;

export default async function SupportPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/support");
  if (!session.staffRole || !can(session.staffRole, "support")) redirect("/admin");

  return (
    <AdminShell
      active="/admin/support"
      username={session.username}
      role={session.staffRole}
      title="Chăm sóc khách hàng"
      subtitle="Hộp thư hỗ trợ • Trả lời và quản lý yêu cầu"
    >
      <SupportInbox />
    </AdminShell>
  );
}
