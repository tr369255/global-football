import type { Viewport } from "next";
import Link from "next/link";
import VisitTracker from "@/components/VisitTracker";
import HomeClient from "@/components/home/HomeClient";
import SupportChat from "@/components/support/SupportChat";

// Trang chủ tối ưu cho điện thoại (mobile-first); máy tính mở rộng thành lưới 2–3 cột.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B0F19",
};

const news = [
  { category: "TIN QUỐC TẾ", title: "Những câu chuyện đáng chú ý của bóng đá thế giới", href: "/news" },
  { category: "CHUYỂN NHƯỢNG", title: "Thị trường chuyển nhượng và những thương vụ được quan tâm", href: "/news" },
  { category: "PHÂN TÍCH", title: "Chiến thuật và những cuộc đối đầu đáng chờ đợi", href: "/news" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0B0F19] pb-40 text-white lg:pb-10">
      <VisitTracker />
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({"@context":"https://schema.org","@type":"WebSite","name":"GLOBAL FOOTBALL","url":"https://global-football.vercel.app/","description":"Tỷ số, lịch thi đấu và tin tức bóng đá quốc tế"})}} />
      <h1>GLOBAL FOOTBALL - Tỷ số, lịch thi đấu và tin tức bóng đá quốc tế</h1>
      <p>Theo dõi tỷ số bóng đá trực tuyến, lịch thi đấu đầy đủ và tin tức bóng đá quốc tế mới nhất mỗi ngày tại GLOBAL FOOTBALL.</p>
      <HomeClient />
      <SupportChat />

      <section className="mx-auto mt-8 max-w-7xl px-3">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-black uppercase tracking-wide">Tin tức bóng đá</h2><Link href="/news" className="text-xs font-bold text-[#10B981]">Xem tất cả</Link></div>
        <div className="grid gap-3 md:grid-cols-3">
          {news.map((n) => (
            <Link key={n.title} href={n.href} className="rounded-2xl border border-[#1E293B] bg-[#131A2A] p-4">
              <p className="text-[11px] font-bold tracking-widest text-[#10B981]">{n.category}</p>
              <p className="mt-1.5 font-bold leading-6">{n.title}</p>
            </Link>
          ))}
        </div>
      </section>

      <footer className="mx-auto mt-8 max-w-7xl border-t border-[#1E293B] px-3 py-6 text-center">
        <p className="font-black"><span className="text-[#10B981]">GLOBAL</span> FOOTBALL</p>
        <p className="mt-1 text-xs text-slate-500">Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền. © 2026 GLOBAL FOOTBALL.</p>
      </footer>
    </main>
  );
}
