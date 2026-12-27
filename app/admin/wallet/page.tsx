import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminShell from "@/components/AdminShell";
import WalletAdmin from "@/components/wallet/WalletAdmin";

export const instant = false;

// Quản trị GLOBAL WALLET – chỉ Super Admin (API kiểm tra lại vai trò từ cơ sở dữ liệu ở mỗi yêu cầu).
export default async function AdminWalletPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/wallet");
  if (session.staffRole !== "super_admin") redirect("/admin");
  return (
    <AdminShell active="/admin/wallet" username={session.username} role={session.staffRole} title="GLOBAL WALLET" subtitle="Ví nội bộ • thanh toán dịch vụ, hoàn tiền, đối soát, nhật ký">
      <WalletAdmin />
    </AdminShell>
  );
}
