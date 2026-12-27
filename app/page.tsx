import SiteHeader from "@/components/predict/SiteHeader";
import LiveTicker from "@/components/predict/LiveTicker";
import WatchCenter from "@/components/predict/WatchCenter";
import FootballCalendar from "@/components/predict/FootballCalendar";
import VisitTracker from "@/components/VisitTracker";

const leagues = [
  { name: "Premier League", country: "ANH", icon: "🏴", color: "border-purple-500" },
  { name: "La Liga", country: "TÂY BAN NHA", icon: "🇪🇸", color: "border-orange-500" },
  { name: "Champions League", country: "CHÂU ÂU", icon: "⭐", color: "border-blue-500" },
  { name: "Serie A", country: "Ý", icon: "🇮🇹", color: "border-sky-500" },
  { name: "Bundesliga", country: "ĐỨC", icon: "🇩🇪", color: "border-red-500" },
];

const news = [
  { category: "TIN QUỐC TẾ", title: "Những câu chuyện đáng chú ý của bóng đá thế giới", image: "⚽", description: "Cập nhật những diễn biến mới nhất từ các sân cỏ hàng đầu." },
  { category: "CHUYỂN NHƯỢNG", title: "Thị trường chuyển nhượng và những thương vụ được quan tâm", image: "🔄", description: "Theo dõi thông tin chuyển nhượng và đội hình các câu lạc bộ." },
  { category: "PHÂN TÍCH", title: "Chiến thuật và những cuộc đối đầu đáng chờ đợi", image: "📊", description: "Khám phá chiến thuật, phong độ và câu chuyện phía sau trận đấu." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0B111E] text-white">
      <VisitTracker />
      <div className="border-b border-[#1E293B] bg-[#050914]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 text-xs text-gray-400">
          <span>GLOBAL FOOTBALL • THẾ GIỚI BÓNG ĐÁ</span>
          <span>TRANG TIN BÓNG ĐÁ QUỐC TẾ</span>
        </div>
      </div>

      <SiteHeader />
      <LiveTicker />

      <section className="relative overflow-hidden bg-gradient-to-r from-[#102b25] via-[#102b20] to-[#101b31]">
        <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full bg-[#00C853]/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center">
          <div>
            <div className="mb-5 inline-block rounded-full border border-green-400/30 bg-green-400/10 px-4 py-2 text-xs font-bold tracking-widest text-[#00C853]">
              THE WORLD OF FOOTBALL
            </div>
            <h1 className="text-4xl font-black leading-tight md:text-6xl">
              TẤT CẢ THẾ GIỚI
              <span className="block text-[#00C853]">BÓNG ĐÁ</span>
              TRONG TẦM TAY
            </h1>
            <p className="mt-6 max-w-lg leading-7 text-gray-300">
              Theo dõi lịch thi đấu, tỷ số, bảng xếp hạng và tin tức bóng đá
              từ những giải đấu hàng đầu thế giới.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href="/bongda" className="rounded-lg bg-[#00C853] px-6 py-3 font-bold text-black transition hover:bg-green-400">
                Xem trận đấu
              </a>
              <a href="#news" className="rounded-lg border border-white/20 px-6 py-3 font-bold hover:bg-white/10">
                Đọc tin tức
              </a>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <div className="flex h-64 w-64 items-center justify-center rounded-full border border-green-400/20 bg-green-400/5 text-9xl shadow-2xl shadow-green-500/10 md:h-80 md:w-80 md:text-[150px]">
              ⚽
            </div>
          </div>
        </div>
      </section>

      <WatchCenter />

      <section id="leagues" className="bg-[#0E1626] py-14">
        <div className="mx-auto max-w-7xl px-5">
          <p className="text-sm font-bold tracking-widest text-[#00C853]">COMPETITIONS</p>
          <h2 className="mb-8 mt-2 text-3xl font-black">GIẢI ĐẤU HÀNG ĐẦU</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {leagues.map((league) => (
              <div key={league.name} className={`rounded-xl border-l-4 ${league.color} border-y border-r border-[#1E293B] bg-[#131C2E] p-5 transition hover:-translate-y-1`}>
                <div className="text-4xl">{league.icon}</div>
                <h3 className="mt-5 font-bold">{league.name}</h3>
                <p className="mt-2 text-xs tracking-wider text-gray-400">{league.country}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FootballCalendar />

      <section id="news" className="bg-[#0E1626] py-14">
        <div className="mx-auto max-w-7xl px-5">
          <p className="text-sm font-bold tracking-widest text-[#00C853]">LATEST NEWS</p>
          <h2 className="mb-8 mt-2 text-3xl font-black">TIN TỨC BÓNG ĐÁ</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {news.map((item) => (
              <article key={item.title} className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#131C2E] transition hover:border-green-400/40">
                <div className="flex h-44 items-center justify-center bg-gradient-to-br from-green-900/50 to-blue-900/40 text-7xl">
                  {item.image}
                </div>
                <div className="p-6">
                  <p className="text-xs font-bold tracking-widest text-[#00C853]">{item.category}</p>
                  <h3 className="mt-3 text-lg font-bold leading-7">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-gray-400">{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1E293B] bg-[#050914] px-5 py-10 text-center">
        <h2 className="text-2xl font-black"><span className="text-[#00C853]">GLOBAL</span> FOOTBALL</h2>
        <p className="mt-3 text-sm text-gray-400">Thế giới bóng đá trong tầm tay.</p>
        <p className="mt-6 text-xs text-gray-600">© 2026 GLOBAL FOOTBALL. All rights reserved.</p>
      </footer>
    </main>
  );
}