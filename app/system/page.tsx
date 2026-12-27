import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";

export const instant = false;

// Trang Hệ thống đã gộp vào Admin → Hệ thống.
export default async function SystemPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login?next=/admin/system");
  redirect(session.staffRole ? "/admin/system" : "/");
}
