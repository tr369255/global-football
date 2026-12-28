import type { Viewport } from "next";
import AdminPrefsLock from "@/components/admin/AdminPrefsLock";

// Khóa bố cục máy tính cho toàn bộ khu Admin: điện thoại hiển thị đủ khung 1440px (thu nhỏ cho vừa, vẫn phóng to được).
// Trang chủ (/) giữ giao diện điện thoại riêng.
export const viewport: Viewport = {
  width: 1440,
  initialScale: undefined,
  userScalable: true,
  themeColor: "#070d1a",
};

const LOCK = `try{var d=document.documentElement;d.dataset.theme="dark";d.dataset.view="desktop";}catch(e){}`;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-w-[1280px]">
      <script dangerouslySetInnerHTML={{ __html: LOCK }} />
      <AdminPrefsLock />
      {children}
    </div>
  );
}
