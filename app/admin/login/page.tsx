import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import AdminLoginForm from "@/components/AdminLoginForm";

export const instant = false;
export const metadata = { title: "Đăng nhập quản trị • GLOBAL FOOTBALL" };

// Cổng đăng nhập riêng cho khu vực quản trị (dùng chung API đăng nhập hiện có, không đổi hệ thống đăng nhập).
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; denied?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/admin") && !sp.next.startsWith("/admin/login") ? sp.next : "/admin";
  const session = await getCurrentSession();
  if (session?.staffRole) redirect(next);
  return <AdminLoginForm next={next} denied={!!sp.denied || (!!session && !session.staffRole)} />;
}
