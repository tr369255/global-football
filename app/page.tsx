import type { Viewport } from "next";
import dynamic from "next/dynamic";
import HomeBlocks from "@/components/site/HomeBlocks";

// Theo dõi lượt truy cập không hiển thị giao diện → tách chunk riêng, không chặn nội dung đầu trang.
const VisitTracker = dynamic(() => import("@/components/VisitTracker"));

const SITE_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "GLOBAL FOOTBALL",
  url: "https://global-football.vercel.app/",
  description: "Tỷ số, lịch thi đấu và tin tức bóng đá quốc tế",
});

// Trang chủ tối ưu cho điện thoại (mobile-first); máy tính mở rộng thành lưới 2–3 cột.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B0F19",
};

// Nội dung trang chủ là các KHỐI do Admin quản lý (Admin › Quản lý giao diện › Khối nội dung).
// Mặc định (lib/site-config.ts → HOME_DEFAULT_BLOCKS) tái hiện y nguyên trang chủ cũ.
export default function Home() {
  return (
    <main className="min-h-screen bg-[#0B0F19] pb-40 text-white lg:pb-10">
      <VisitTracker />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_JSON_LD }} />
      <HomeBlocks />
    </main>
  );
}
