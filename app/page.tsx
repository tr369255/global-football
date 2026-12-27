import Link from "next/link";
import AuthButtons from "@/components/AuthButtons";
import VisitTracker from "@/components/VisitTracker";

const leagues = [
  { name: "Premier League", country: "ANH", icon: "🏴", color: "border-purple-500" },
  { name: "La Liga", country: "TÂY BAN NHA", icon: "🇪🇸", color: "border-orange-500" },
  { name: "Champions League", country: "CHÂU ÂU", icon: "⭐", color: "border-blue-500" },
  { name: "Serie A", country: "Ý", icon: "🇮🇹", color: "border-sky-500" },
  { name: "Bundesliga", country: "ĐỨC", icon: "🇩🇪", color: "border-red-500" },
];

const matches = [
  { league: "PREMIER LEAGUE", home: "Manchester City", away: "Arsenal", homeIcon: "🔵", awayIcon: "🔴", time: "20:00" },
  { league: "LA LIGA", home: "Real Madrid", away: "Barcelona", homeIcon: "⚪", awayIcon: "🔵", time: "21:00" },
  { league: "SERIE A", home: "Inter Milan", away: "AC Milan", homeIcon: "🔵", awayIcon: "🔴", time: "22:00" },
];

const news = [
  { category: "TIN QUỐC TẾ", title: "Những câu chuyện đáng chú ý của bóng đá thế giới", image: "⚽", description: "Cập nhật những diễn biến mới nhất từ các sân cỏ hàng đầu." },
  { category: "CHUYỂN NHƯỢNG", title: "Thị trường chuyển nhượng và những thương vụ được quan tâm", image: "🔄", description: "Theo dõi thông tin chuyển nhượng và đội hình các câu lạc bộ." },
  { category: "PHÂN TÍCH", title: "Chiến thuật và những cuộc đối đầu đáng chờ đợi", image: "📊", description: "Khám phá chiến thuật, phong độ và câu chuyện phía sau trận đấu." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#080d18] text-white">
      <VisitTracker />
      <div className="border-b border-white/10 bg-[#050914]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 text-xs text-gray-400">
          <span>GLOBAL FOOTBALL • THẾ GIỚI BÓNG ĐÁ</span>
          <span>TRANG TIN BÓNG ĐÁ QUỐC TẾ</span>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0b1220]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Link href="/" className="text-2xl font-black tracking-tight">
            <span className="text-green-400">GLOBAL</span> FOOTBALL
          </Link>

          <nav className="flex flex-wrap items-center gap-5 text-sm font-semibold text-gray-300">
            <Link href="/" className="text-green-400">Trang chủ</Link>
            <Link href="/live" className="hover:text-green-400">Tỷ số</Link>
            <Link href="/fixtures" className="hover:text-green-400">Lịch đấu</Link>
            <Link href="/standings" className="hover:text-green-400">BXH</Link>
            <Link href="/leagues" className="hover:text-green-400">Giải đấu</Link>
            <Link href="/teams" className="hover:text-green-400">Đội bóng</Link>
            <Link href="/players" className="hover:text-green-400">Cầu thủ</Link>
            <Link href="/predictions" className="hover:text-green-400">Dự đoán</Link>
            <Link href="/news" className="hover:text-green-400">Tin tức</Link>
            <Link href="/search" className="hover:text-green-400">🔍</Link>
            <Link href="/bongda" className="hover:text-green-400">Livescore</Link>
            <Link href="/system" className="hover:text-green-400">Hệ thống</Link>
          </nav>

          <AuthButtons />
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-r from-[#102b25] via-[#102b20] to-[#101b31]">
        <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full bg-green-500/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center">
          <div>
            <div className="mb-5 inline-block rounded-full border border-green-400/30 bg-green-400/10 px-4 py-2 text-xs font-bold tracking-widest text-green-400">
              THE WORLD OF FOOTBALL
            </div>
            <h1 className="text-4xl font-black leading-tight md:text-6xl">
              TẤT CẢ THẾ GIỚI
              <span className="block text-green-400">BÓNG ĐÁ</span>
              TRONG TẦM TAY
            </h1>
            <p className="mt-6 max-w-lg leading-7 text-gray-300">
              Theo dõi lịch thi đấu, tỷ số, bảng xếp hạng và tin tức bóng đá
              từ những giải đấu hàng đầu thế giới.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href="/bongda" className="rounded-lg bg-green-500 px-6 py-3 font-bold text-black transition hover:bg-green-400">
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

      <section id="scores" className="mx-auto max-w-7xl px-5 py-14">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold tracking-widest text-green-400">MATCH CENTER</p>
            <h2 className="mt-2 text-3xl font-black">TỶ SỐ & TRẬN ĐẤU</h2>
          </div>
          <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-xs text-yellow-300">
            DỮ LIỆU MINH HỌA
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {matches.map((match) => (
            <div key={match.home} className="rounded-xl border border-white/10 bg-[#111a2b] p-5 transition hover:border-green-400/50">
              <div className="mb-6 flex items-center justify-between text-xs font-bold text-green-400">
                <span>{match.league}</span>
                <span className="text-gray-400">{match.time}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-1 flex-col items-center gap-3 text-center">
                  <span className="text-4xl">{match.homeIcon}</span>
                  <span className="text-sm font-bold">{match.home}</span>
                </div>
                <span className="text-xl font-black text-gray-500">VS</span>
                <div className="flex flex-1 flex-col items-center gap-3 text-center">
                  <span className="text-4xl">{match.awayIcon}</span>
                  <span className="text-sm font-bold">{match.away}</span>
                </div>
              </div>
              <div className="mt-6 border-t border-white/10 pt-4 text-center text-xs text-gray-400">
                Lịch đấu minh họa – chưa kết nối dữ liệu thật
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="leagues" className="bg-[#0c1423] py-14">
        <div className="mx-auto max-w-7xl px-5">
          <p className="text-sm font-bold tracking-widest text-green-400">COMPETITIONS</p>
          <h2 className="mb-8 mt-2 text-3xl font-black">GIẢI ĐẤU HÀNG ĐẦU</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {leagues.map((league) => (
              <div key={league.name} className={`rounded-xl border-l-4 ${league.color} border-y border-r border-white/10 bg-[#151f31] p-5 transition hover:-translate-y-1`}>
                <div className="text-4xl">{league.icon}</div>
                <h3 className="mt-5 font-bold">{league.name}</h3>
                <p className="mt-2 text-xs tracking-wider text-gray-400">{league.country}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="fixtures" className="mx-auto max-w-7xl px-5 py-14">
        <p className="text-sm font-bold tracking-widest text-green-400">FOOTBALL CALENDAR</p>
        <h2 className="mb-5 mt-2 text-3xl font-black">LỊCH THI ĐẤU</h2>
        <div className="rounded-xl border border-white/10 bg-[#111a2b] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">Lịch bóng đá toàn cầu</h3>
              <p className="mt-2 text-sm text-gray-400">Lịch thi đấu sẽ được cập nhật sau khi kết nối nguồn dữ liệu.</p>
            </div>
            <span className="rounded-lg bg-yellow-500/10 px-4 py-2 text-xs font-bold text-yellow-300">ĐANG XÂY DỰNG</span>
          </div>
        </div>
      </section>

      <section id="news" className="bg-[#0c1423] py-14">
        <div className="mx-auto max-w-7xl px-5">
          <p className="text-sm font-bold tracking-widest text-green-400">LATEST NEWS</p>
          <h2 className="mb-8 mt-2 text-3xl font-black">TIN TỨC BÓNG ĐÁ</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {news.map((item) => (
              <article key={item.title} className="overflow-hidden rounded-xl border border-white/10 bg-[#151f31] transition hover:border-green-400/40">
                <div className="flex h-44 items-center justify-center bg-gradient-to-br from-green-900/50 to-blue-900/40 text-7xl">
                  {item.image}
                </div>
                <div className="p-6">
                  <p className="text-xs font-bold tracking-widest text-green-400">{item.category}</p>
                  <h3 className="mt-3 text-lg font-bold leading-7">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-gray-400">{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#050914] px-5 py-10 text-center">
        <h2 className="text-2xl font-black"><span className="text-green-400">GLOBAL</span> FOOTBALL</h2>
        <p className="mt-3 text-sm text-gray-400">Thế giới bóng đá trong tầm tay.</p>
        <p className="mt-6 text-xs text-gray-600">© 2026 GLOBAL FOOTBALL. All rights reserved.</p>
      </footer>
    </main>
  );
}