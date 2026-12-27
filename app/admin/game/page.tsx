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
    <AdminShell active="/admin/game" username={session.username} role={session.staffRole} title="Trận đấu & Kèo" subtitle="Giải đấu, trận đấu, kèo chính, kèo phụ, phiếu dự đoán">
      <PredictAdmin isSuper={session.staffRole === "super_admin"} embedded />
    </AdminShell>
  );
}
