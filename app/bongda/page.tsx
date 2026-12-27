"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/* ===================== Kiểu dữ liệu ===================== */
type LeagueId = "epl" | "laliga" | "seriea" | "bundesliga" | "ucl" | "jpcup";
type Status = "H1" | "HT" | "H2" | "FT";
type Pair = [number, number];

type Match = {
  id: string;
  league: LeagueId;
  home: string;
  away: string;
  score: Pair;
  minute: number;
  status: Status;
  possession: Pair;
  corners: Pair;
  shots: Pair;
  yellow: Pair;
  red: Pair;
};

type News = { id: number; title: string; summary: string; league: string; time: string; tag: string };

/* ===================== Dữ liệu giả lập ===================== */
const LEAGUES: { id: LeagueId; name: string; country: string }[] = [
  { id: "epl", name: "Ngoại hạng Anh", country: "Anh" },
  { id: "laliga", name: "La Liga", country: "Tây Ban Nha" },
  { id: "seriea", name: "Serie A", country: "Ý" },
  { id: "bundesliga", name: "Bundesliga", country: "Đức" },
  { id: "ucl", name: "Champions League", country: "Châu Âu" },
  { id: "jpcup", name: "Cúp Hoàng Đế Nhật Bản", country: "Nhật Bản" },
];

const INITIAL_MATCHES: Match[] = [
  { id: "m1", league: "epl", home: "Manchester City", away: "Arsenal", score: [1, 1], minute: 26, status: "H1", possession: [56, 44], corners: [3, 2], shots: [7, 4], yellow: [1, 0], red: [0, 0] },
  { id: "m2", league: "epl", home: "Liverpool", away: "Chelsea", score: [2, 0], minute: 82, status: "H2", possession: [61, 39], corners: [8, 3], shots: [15, 6], yellow: [2, 3], red: [0, 1] },
  { id: "m3", league: "laliga", home: "Real Madrid", away: "Atlético Madrid", score: [0, 0], minute: 45, status: "HT", possession: [52, 48], corners: [4, 4], shots: [6, 5], yellow: [1, 2], red: [0, 0] },
  { id: "m4", league: "laliga", home: "Barcelona", away: "Sevilla", score: [3, 1], minute: 67, status: "H2", possession: [68, 32], corners: [7, 1], shots: [18, 5], yellow: [0, 2], red: [0, 0] },
  { id: "m5", league: "seriea", home: "Inter Milan", away: "Juventus", score: [1, 0], minute: 38, status: "H1", possession: [49, 51], corners: [2, 5], shots: [5, 6], yellow: [2, 1], red: [0, 0] },
  { id: "m6", league: "seriea", home: "AC Milan", away: "Napoli", score: [2, 2], minute: 90, status: "FT", possession: [47, 53], corners: [6, 6], shots: [12, 14], yellow: [3, 2], red: [0, 0] },
  { id: "m7", league: "jpcup", home: "Kawasaki Frontale", away: "Urawa Reds", score: [0, 1], minute: 14, status: "H1", possession: [58, 42], corners: [1, 0], shots: [3, 2], yellow: [0, 0], red: [0, 0] },
  { id: "m8", league: "jpcup", home: "Vissel Kobe", away: "Yokohama F. Marinos", score: [1, 1], minute: 71, status: "H2", possession: [45, 55], corners: [4, 7], shots: [9, 11], yellow: [1, 1], red: [0, 0] },
];

const NEWS: News[] = [
  { id: 1, tag: "Nóng", league: "Ngoại hạng Anh", time: "15 phút trước", title: "Man City và Arsenal tạo nên cuộc đua song mã đầy kịch tính", summary: "Hai ứng viên vô địch liên tục bám đuổi nhau trên bảng xếp hạng, mỗi điểm số giờ đây đều mang tính quyết định." },
  { id: 2, tag: "Chuyển nhượng", league: "La Liga", time: "1 giờ trước", title: "Real Madrid theo dõi sát sao tiền vệ trẻ người Đức", summary: "Đội bóng Hoàng gia được cho là đã cử tuyển trạch viên đến xem trực tiếp 3 trận gần nhất của cầu thủ này." },
  { id: 3, tag: "Phân tích", league: "Serie A", time: "3 giờ trước", title: "Inter Milan: Hàng thủ thép là chìa khóa của mùa giải", summary: "Chỉ để thủng lưới 9 bàn sau 17 vòng, Inter đang sở hữu hàng phòng ngự tốt nhất châu Âu." },
  { id: 4, tag: "Châu Á", league: "Cúp Hoàng Đế Nhật Bản", time: "5 giờ trước", title: "Kawasaki Frontale hướng tới chức vô địch Cúp Hoàng Đế", summary: "Đội bóng xứ Kanagawa thể hiện phong độ ấn tượng với chuỗi 6 trận thắng liên tiếp ở mọi đấu trường." },
];

const OTHER_SPORTS = [
  { name: "Bóng rổ", icon: "🏀", live: 5 },
  { name: "Quần vợt", icon: "🎾", live: 8 },
  { name: "Bóng chuyền", icon: "🏐", live: 3 },
  { name: "Bóng bàn", icon: "🏓", live: 4 },
  { name: "Esports", icon: "🎮", live: 6 },
];

const FAV_KEY = "bongda-favorites";

/* ===================== Hàm tiện ích ===================== */
const isLive = (m: Match) => m.status === "H1" || m.status === "H2" || m.status === "HT";
const leagueName = (id: LeagueId) => LEAGUES.find((l) => l.id === id)?.name ?? id;
const rnd = (n: number) => Math.floor(Math.random() * n);

function minuteLabel(m: Match) {
  if (m.status === "H1") return `Hiệp 1 ${m.minute}'`;
  if (m.status === "H2") return `Hiệp 2 ${m.minute}'`;
  if (m.status === "HT") return "Nghỉ giữa hiệp";
  return "Kết thúc";
}

function bump(p: Pair, side: 0 | 1, by = 1): Pair {
  return side === 0 ? [p[0] + by, p[1]] : [p[0], p[1] + by];
}

/** Mô phỏng 1 nhịp cập nhật của một trận */
function simulate(m: Match): Match {
  if (m.status === "FT") return m;
  const next: Match = { ...m };

  if (m.status === "HT") {
    if (Math.random() < 0.5) {
      next.status = "H2";
      next.minute = 46;
    }
    return next;
  }

  next.minute = m.minute + 1 + rnd(3);
  if (m.status === "H1" && next.minute >= 45) {
    next.minute = 45;
    next.status = "HT";
  } else if (m.status === "H2" && next.minute >= 90) {
    next.minute = 90;
    next.status = "FT";
  }

  const side = (Math.random() < 0.5 ? 0 : 1) as 0 | 1;
  if (Math.random() < 0.6) next.shots = bump(m.shots, side);
  if (Math.random() < 0.3) next.corners = bump(m.corners, side);
  if (Math.random() < 0.15) next.yellow = bump(m.yellow, side);
  if (Math.random() < 0.02) next.red = bump(m.red, side);
  if (Math.random() < 0.15) next.score = bump(m.score, side);

  const shift = rnd(5) - 2;
  const home = Math.min(80, Math.max(20, m.possession[0] + shift));
  next.possession = [home, 100 - home];
  return next;
}

function changed(a: Match, b: Match) {
  return a.score[0] !== b.score[0] || a.score[1] !== b.score[1] || a.minute !== b.minute || a.status !== b.status;
}

/* ===================== Component chính ===================== */
export default function BongDaPage() {
  const [tab, setTab] = useState<"live" | "news">("live");
  const [matches, setMatches] = useState<Match[]>(INITIAL_MATCHES);
  const [filter, setFilter] = useState<"all" | LeagueId>("all");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [flash, setFlash] = useState<Record<string, boolean>>({});
  const [lastUpdate, setLastUpdate] = useState<string>("");
  const [countdown, setCountdown] = useState(10);
  const matchesRef = useRef(matches);
  useEffect(() => {
    matchesRef.current = matches;
  }, [matches]);

  // Đọc danh sách yêu thích đã lưu
  const favLoaded = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = localStorage.getItem(FAV_KEY);
        if (saved) setFavorites(JSON.parse(saved));
      } catch {}
      favLoaded.current = true;
      setLastUpdate(new Date().toLocaleTimeString("vi-VN"));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (favLoaded.current) localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  }, [favorites]);

  const refresh = useCallback(() => {
    const prev = matchesRef.current;
    const next = prev.map(simulate);
    matchesRef.current = next;
    const ids = next.filter((m, i) => changed(prev[i], m)).map((m) => m.id);
    setMatches(next);
    setLastUpdate(new Date().toLocaleTimeString("vi-VN"));
    setCountdown(10);
    if (ids.length) {
      setFlash((f) => ({ ...f, ...Object.fromEntries(ids.map((id) => [id, true])) }));
      setTimeout(() => {
        setFlash((f) => {
          const copy = { ...f };
          ids.forEach((id) => delete copy[id]);
          return copy;
        });
      }, 1500);
    }
  }, []);

  // Tự động cập nhật mỗi 10 giây
  useEffect(() => {
    const timer = setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (countdown === 0) refresh();
  }, [countdown, refresh]);

  const toggleFav = (id: string) =>
    setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  const liveCount = matches.filter(isLive).length;

  const grouped = useMemo(() => {
    return LEAGUES.filter((l) => filter === "all" || l.id === filter)
      .map((l) => ({ league: l, items: matches.filter((m) => m.league === l.id) }))
      .filter((g) => g.items.length > 0);
  }, [matches, filter]);

  const favMatches = matches.filter((m) => favorites.includes(m.id));

  const tickerText = matches
    .filter(isLive)
    .map((m) => `⚽ ${m.home} ${m.score[0]} - ${m.score[1]} ${m.away} (${minuteLabel(m)})`)
    .join("     •     ");

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f4f6] text-[13px] text-gray-800">
      <style>{`
        @keyframes bongda-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .bongda-marquee { animation: bongda-marquee 40s linear infinite; }
        .bongda-marquee:hover { animation-play-state: paused; }
      `}</style>

      {/* ===== Header ===== */}
      <header className="sticky top-0 z-20 flex h-12 items-center justify-between bg-[#1b2420] px-4 text-white shadow">
        <div className="flex items-center gap-4">
          <span className="text-base font-bold tracking-wide">⚽ BÓNG ĐÁ <span className="text-red-400">LIVE</span></span>
          <nav className="flex rounded bg-black/30 p-0.5">
            {([
              ["live", "Tỷ số trực tuyến"],
              ["news", "Tin tức bóng đá"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`rounded px-3 py-1 text-xs font-semibold transition ${
                  tab === key ? "bg-[#4b6058] text-white" : "text-gray-300 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/system" className="rounded border border-white/20 px-3 py-1 text-xs hover:bg-white/10">
            Global System
          </Link>
          <Link href="/#news" className="rounded border border-white/20 px-3 py-1 text-xs hover:bg-white/10">
            Tin tức
          </Link>
          <Link href="/admin" className="rounded bg-[#4b6058] px-3 py-1 text-xs font-semibold hover:bg-[#5b7369]">
            Admin
          </Link>
        </div>
      </header>

      <div className="flex flex-1">
        {/* ===== Sidebar ===== */}
        <aside className="w-[240px] shrink-0 bg-[#232d29] text-gray-200">
          <div className="border-b border-white/10 bg-[#1b2420] px-4 py-3 text-sm font-bold uppercase tracking-wider text-white">
            Thể thao
          </div>

          {/* Yêu thích */}
          <SidebarBlock title={`Yêu thích (${favMatches.length})`}>
            {favMatches.length === 0 ? (
              <p className="px-4 py-2 text-xs text-gray-400">Bấm ★ để thêm trận yêu thích</p>
            ) : (
              favMatches.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 px-4 py-1.5 hover:bg-white/5">
                  <div className="min-w-0">
                    <p className="truncate text-xs">
                      {m.home} <b className="text-white">{m.score[0]}-{m.score[1]}</b> {m.away}
                    </p>
                    <p className="text-[10px] font-semibold text-red-400">{minuteLabel(m)}</p>
                  </div>
                  <button
                    onClick={() => toggleFav(m.id)}
                    className="shrink-0 rounded bg-red-600/80 px-1.5 py-0.5 text-[10px] text-white hover:bg-red-600"
                  >
                    Xóa
                  </button>
                </div>
              ))
            )}
          </SidebarBlock>

          {/* Đặc trưng */}
          <SidebarBlock title="Đặc trưng">
            <SidebarItem active={filter === "all"} onClick={() => setFilter("all")} label="Tất cả trực tiếp" count={liveCount} />
            {LEAGUES.map((l) => (
              <SidebarItem
                key={l.id}
                active={filter === l.id}
                onClick={() => {
                  setFilter(l.id);
                  setTab("live");
                }}
                label={l.name}
                count={matches.filter((m) => m.league === l.id && isLive(m)).length}
              />
            ))}
          </SidebarBlock>

          {/* Môn thể thao */}
          <SidebarBlock title="Môn thể thao">
            <SportRow icon="⚽" name="Bóng đá" live={liveCount} active />
            {OTHER_SPORTS.map((s) => (
              <SportRow key={s.name} icon={s.icon} name={s.name} live={s.live} />
            ))}
          </SidebarBlock>
        </aside>

        {/* ===== Main ===== */}
        <main className="min-w-0 flex-1">
          {/* Marquee */}
          <div className="flex h-8 items-center overflow-hidden border-b border-gray-300 bg-white">
            <span className="z-10 flex h-full shrink-0 items-center bg-red-600 px-3 text-xs font-bold text-white">TRỰC TIẾP</span>
            <div className="overflow-hidden whitespace-nowrap">
              <div className="bongda-marquee inline-block whitespace-nowrap text-xs font-medium text-gray-700">
                <span className="px-4">{tickerText || "Hiện không có trận đấu trực tiếp"}</span>
                <span className="px-4">{tickerText || "Hiện không có trận đấu trực tiếp"}</span>
              </div>
            </div>
          </div>

          {tab === "live" ? (
            <div className="space-y-3 p-3">
              {/* Thanh điều khiển */}
              <div className="flex items-center justify-between rounded border border-gray-300 bg-white px-3 py-2">
                <p className="text-xs text-gray-600">
                  <span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-red-600" />
                  <b className="text-red-600">{liveCount}</b> trận đang diễn ra · Cập nhật lúc {lastUpdate} · Tự động sau{" "}
                  <b>{countdown}s</b>
                </p>
                <button
                  onClick={refresh}
                  className="rounded bg-[#4b6058] px-3 py-1 text-xs font-semibold text-white hover:bg-[#3c4d46]"
                >
                  ⟳ Cập nhật ngay
                </button>
              </div>

              {grouped.length === 0 && (
                <div className="rounded border border-gray-300 bg-white p-6 text-center text-gray-500">
                  Không có trận đấu nào của {filter !== "all" && leagueName(filter)} lúc này.
                </div>
              )}

              {grouped.map(({ league, items }) => {
                const isClosed = collapsed[league.id];
                return (
                  <section key={league.id} className="overflow-hidden rounded border border-gray-300 bg-white">
                    <button
                      onClick={() => setCollapsed((c) => ({ ...c, [league.id]: !c[league.id] }))}
                      className="flex w-full items-center justify-between bg-[#4b6058] px-3 py-1.5 text-left text-white"
                    >
                      <span className="text-xs font-bold">
                        {league.country}: {league.name}{" "}
                        <span className="font-normal text-gray-200">({items.length} trận)</span>
                      </span>
                      <span className={`text-xs transition-transform ${isClosed ? "-rotate-90" : ""}`}>▼</span>
                    </button>

                    {!isClosed && (
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="bg-gray-100 text-[11px] uppercase text-gray-500">
                            <th className="w-[130px] border border-gray-200 px-2 py-1 text-left">Trạng thái</th>
                            <th className="border border-gray-200 px-2 py-1 text-left">Trận đấu</th>
                            <th className="w-[130px] border border-gray-200 px-2 py-1">Kiểm soát bóng</th>
                            <th className="w-[70px] border border-gray-200 px-2 py-1">Phạt góc</th>
                            <th className="w-[70px] border border-gray-200 px-2 py-1">Cú sút</th>
                            <th className="w-[90px] border border-gray-200 px-2 py-1">Thẻ phạt</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((m) => (
                            <MatchRow
                              key={m.id}
                              m={m}
                              fav={favorites.includes(m.id)}
                              flashing={!!flash[m.id]}
                              onFav={() => toggleFav(m.id)}
                            />
                          ))}
                        </tbody>
                      </table>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-3 p-3 md:grid-cols-2">
              {NEWS.map((n) => (
                <article key={n.id} className="rounded border border-gray-300 bg-white p-4 hover:shadow">
                  <div className="mb-2 flex items-center gap-2 text-[11px]">
                    <span className="rounded bg-red-600 px-1.5 py-0.5 font-bold text-white">{n.tag}</span>
                    <span className="font-semibold text-[#4b6058]">{n.league}</span>
                    <span className="text-gray-400">· {n.time}</span>
                  </div>
                  <h3 className="mb-1 text-sm font-bold text-gray-900">{n.title}</h3>
                  <p className="text-xs leading-relaxed text-gray-600">{n.summary}</p>
                </article>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/* ===================== Component phụ ===================== */
function SidebarBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-white/10 py-2">
      <p className="px-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">{title}</p>
      {children}
    </div>
  );
}

function SidebarItem({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center justify-between px-4 py-1.5 text-left text-xs transition ${
        active ? "border-l-2 border-red-500 bg-white/10 font-semibold text-white" : "hover:bg-white/5"
      }`}
    >
      <span>{label}</span>
      {count > 0 && <span className="rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">{count}</span>}
    </button>
  );
}

function SportRow({ icon, name, live, active }: { icon: string; name: string; live: number; active?: boolean }) {
  return (
    <div className={`flex items-center justify-between px-4 py-1.5 text-xs ${active ? "font-semibold text-white" : "hover:bg-white/5"}`}>
      <span>
        <span className="mr-2">{icon}</span>
        {name}
      </span>
      {live > 0 && <span className="rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">{live}</span>}
    </div>
  );
}

function MatchRow({ m, fav, flashing, onFav }: { m: Match; fav: boolean; flashing: boolean; onFav: () => void }) {
  const live = isLive(m);
  return (
    <tr className={`transition-colors duration-700 ${flashing ? "bg-green-100" : "hover:bg-gray-50"}`}>
      {/* Cột 1: yêu thích + tỷ số + phút */}
      <td className="border border-gray-200 px-2 py-1.5">
        <div className="flex items-center gap-2">
          <button
            onClick={onFav}
            title={fav ? "Bỏ yêu thích" : "Thêm yêu thích"}
            className={`text-base leading-none ${fav ? "text-yellow-500" : "text-gray-300 hover:text-yellow-400"}`}
          >
            ★
          </button>
          <div>
            <p className="font-bold text-gray-900">
              {m.score[0]} - {m.score[1]}
            </p>
            <p className={`text-[11px] font-bold ${live ? "text-red-600" : "text-gray-400"}`}>
              {minuteLabel(m)}
              {(m.status === "H1" || m.status === "H2") && <span className="ml-0.5 animate-pulse">●</span>}
            </p>
          </div>
        </div>
      </td>

      {/* Cột 2: tên đội + tỷ số */}
      <td className="border border-gray-200 px-2 py-1.5">
        <TeamLine name={m.home} goals={m.score[0]} win={m.score[0] > m.score[1]} red={m.red[0]} />
        <TeamLine name={m.away} goals={m.score[1]} win={m.score[1] > m.score[0]} red={m.red[1]} />
      </td>

      {/* Kiểm soát bóng */}
      <td className="border border-gray-200 px-2 py-1.5">
        <div className="flex justify-between text-[11px] font-semibold">
          <span>{m.possession[0]}%</span>
          <span>{m.possession[1]}%</span>
        </div>
        <div className="mt-1 flex h-1.5 overflow-hidden rounded bg-gray-200">
          <div className="bg-[#4b6058] transition-all duration-700" style={{ width: `${m.possession[0]}%` }} />
          <div className="flex-1 bg-red-400" />
        </div>
      </td>

      <StatCell pair={m.corners} />
      <StatCell pair={m.shots} />

      {/* Thẻ phạt */}
      <td className="border border-gray-200 px-2 py-1.5 text-center text-[11px]">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center justify-center gap-1.5">
            <span className="inline-flex items-center gap-0.5">
              <span className="inline-block h-3 w-2 rounded-sm bg-yellow-400" />
              {m.yellow[i]}
            </span>
            <span className="inline-flex items-center gap-0.5">
              <span className="inline-block h-3 w-2 rounded-sm bg-red-600" />
              {m.red[i]}
            </span>
          </div>
        ))}
      </td>
    </tr>
  );
}

function TeamLine({ name, goals, win, red }: { name: string; goals: number; win: boolean; red: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={`truncate ${win ? "font-bold text-gray-900" : "text-gray-700"}`}>
        {name}
        {red > 0 && <span className="ml-1 inline-block h-3 w-2 rounded-sm bg-red-600 align-middle" />}
      </span>
      <span className={`w-5 text-right ${win ? "font-bold" : ""}`}>{goals}</span>
    </div>
  );
}

function StatCell({ pair }: { pair: Pair }) {
  return (
    <td className="border border-gray-200 px-2 py-1.5 text-center text-[11px]">
      <div className="font-semibold text-gray-800">{pair[0]}</div>
      <div className="text-gray-600">{pair[1]}</div>
    </td>
  );
}
