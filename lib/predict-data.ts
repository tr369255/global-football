// Dữ liệu minh họa cho khu Dự đoán (điểm ảo, không dùng tiền thật).
// Đây là dữ liệu khởi tạo: khi Admin chỉnh sửa, danh sách trận được lưu vào cơ sở dữ liệu
// (gf_predict_state, key "matches") và dùng chung cho Trang chủ và /admin.
export type Odds1x2 = { home: number; draw: number; away: number };
export type LeagueKey = string;
export type PMatch = {
  id: string;
  league: string; // tên giải hiển thị
  leagueKey: LeagueKey;
  home: string;
  away: string;
  homeShort: string;
  awayShort: string;
  homeLogo: string; // ký hiệu dự phòng khi không có logo
  awayLogo: string;
  homeColor?: string;
  awayColor?: string;
  status: "live" | "upcoming" | "finished";
  minute?: number;
  kickoff?: string; // "23:30" giờ Việt Nam
  day?: number; // 0 = hôm nay, 1 = ngày mai... (dữ liệu mẫu)
  date?: string; // "YYYY-MM-DD" ngày đá theo giờ Việt Nam (Admin chọn, không giới hạn số ngày)
  score: [number, number];
  corners: [number, number];
  yellow: [number, number];
  odds: Odds1x2;
  hdp: { line: number; home: number; away: number };
  ou: { line: number; over: number; under: number };
  extra: number;
  locked?: string;
  kind?: "normal" | "virtual"; // trận thường 90 phút hoặc bóng đá ảo 20 phút
  mainLocks?: { x12?: boolean; hdp?: boolean; ou?: boolean }; // khóa riêng từng kèo chính
  markets?: Market[]; // kèo phụ do Admin chỉnh; không có thì dùng kèo phụ mặc định
  minuteAt?: number; // thời điểm (ms) Admin ghi nhận phút `minute` – phút LIVE tự chạy tiếp
  ht?: [number, number]; // tỷ số hiệp 1 (dùng khi chốt kèo hiệp 1)
  settledAt?: string; // thời điểm Admin chốt kết quả & trả thưởng
};

export type MarketPick = { id: string; label: string; odd: number; locked?: boolean };
export type Market = { id: string; name: string; locked?: boolean; picks: MarketPick[] };

export type LeagueInfo = { key: LeagueKey; label: string; name: string; group: string; flag?: string; hidden?: boolean };

/** Nhóm giải đấu theo thứ tự hiển thị trên thanh bên trái. */
export const LEAGUE_GROUPS = ["Cúp Châu Âu", "Anh", "Tây Ban Nha, Ý, Đức, Pháp", "Việt Nam & Châu Á", "Quốc tế & Châu Mỹ", "Bóng Đá Ảo 20 phút", "Khác"] as const;
export const FLAGS = ["🇪🇺", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "🇪🇸", "🇮🇹", "🇩🇪", "🇫🇷", "🇻🇳", "🇸🇦", "🇯🇵", "🇰🇷", "🌏", "🌍", "🌎", "🇺🇸", "🇧🇷", "🇦🇷", "🇵🇹", "🇳🇱", "🇹🇭", "🇮🇩", "🏆", "⚽", "🎮"];

export const LEAGUES: LeagueInfo[] = [
  { key: "ucl", label: "Cúp C1 (UCL)", name: "UEFA CHAMPIONS LEAGUE", group: "Cúp Châu Âu", flag: "🇪🇺" },
  { key: "uel", label: "Europa League", name: "UEFA EUROPA LEAGUE", group: "Cúp Châu Âu", flag: "🇪🇺" },
  { key: "uecl", label: "Conference League", name: "UEFA CONFERENCE LEAGUE", group: "Cúp Châu Âu", flag: "🇪🇺" },
  { key: "epl", label: "Ngoại hạng Anh", name: "NGOẠI HẠNG ANH", group: "Anh", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  { key: "championship", label: "Hạng Nhất Anh", name: "HẠNG NHẤT ANH (CHAMPIONSHIP)", group: "Anh", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  { key: "facup", label: "FA Cup", name: "FA CUP", group: "Anh", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  { key: "laliga", label: "La Liga", name: "LA LIGA", group: "Tây Ban Nha, Ý, Đức, Pháp", flag: "🇪🇸" },
  { key: "seriea", label: "Serie A", name: "SERIE A", group: "Tây Ban Nha, Ý, Đức, Pháp", flag: "🇮🇹" },
  { key: "bundesliga", label: "Bundesliga", name: "BUNDESLIGA", group: "Tây Ban Nha, Ý, Đức, Pháp", flag: "🇩🇪" },
  { key: "ligue1", label: "Ligue 1", name: "LIGUE 1", group: "Tây Ban Nha, Ý, Đức, Pháp", flag: "🇫🇷" },
  { key: "vleague", label: "V-League 1", name: "V-LEAGUE 1", group: "Việt Nam & Châu Á", flag: "🇻🇳" },
  { key: "vncup", label: "Cúp Quốc Gia VN", name: "CÚP QUỐC GIA VIỆT NAM", group: "Việt Nam & Châu Á", flag: "🇻🇳" },
  { key: "afccl", label: "AFC Champions League", name: "AFC CHAMPIONS LEAGUE", group: "Việt Nam & Châu Á", flag: "🌏" },
  { key: "asia", label: "Saudi Pro League", name: "SAUDI PRO LEAGUE", group: "Việt Nam & Châu Á", flag: "🇸🇦" },
  { key: "j1", label: "J1 League", name: "J1 LEAGUE", group: "Việt Nam & Châu Á", flag: "🇯🇵" },
  { key: "k1", label: "K League 1", name: "K LEAGUE 1", group: "Việt Nam & Châu Á", flag: "🇰🇷" },
  { key: "worldcup", label: "World Cup", name: "FIFA WORLD CUP", group: "Quốc tế & Châu Mỹ", flag: "🏆" },
  { key: "aff", label: "ASEAN Cup (AFF Cup)", name: "ASEAN CUP (AFF CUP)", group: "Quốc tế & Châu Mỹ", flag: "🌏" },
  { key: "unl", label: "UEFA Nations League", name: "UEFA NATIONS LEAGUE", group: "Quốc tế & Châu Mỹ", flag: "🇪🇺" },
  { key: "mls", label: "MLS", name: "MLS", group: "Quốc tế & Châu Mỹ", flag: "🇺🇸" },
  { key: "brasileirao", label: "Brasileirão", name: "BRASILEIRÃO", group: "Quốc tế & Châu Mỹ", flag: "🇧🇷" },
  { key: "virtual", label: "Bóng đá ảo 20'", name: "BÓNG ĐÁ ẢO 20 PHÚT", group: "Bóng Đá Ảo 20 phút", flag: "🎮" },
];

/** Tạo mã giải từ tên do Admin tự gõ. */
export function leagueKeyFromName(name: string): string {
  const k = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return k ? `x-${k}` : "";
}

/** Danh sách giải đầy đủ = giải có sẵn + giải Admin thêm + giải xuất hiện trong dữ liệu trận. */
export function mergeLeagues(extra: LeagueInfo[] = [], matches: PMatch[] = [], base: LeagueInfo[] = LEAGUES): LeagueInfo[] {
  const out = [...base];
  const has = (k: string) => out.some((l) => l.key === k);
  for (const l of extra) if (l?.key && !has(l.key)) out.push({ ...l, group: l.group || "Khác" });
  for (const m of matches) if (!has(m.leagueKey)) out.push({ key: m.leagueKey, label: m.league, name: m.league, group: "Khác" });
  return out;
}

/** Bộ lọc giải đấu (giữ để tương thích). */
export const LEAGUE_FILTERS: { key: "all" | LeagueKey; label: string }[] = [{ key: "all", label: "Tất cả" }, ...LEAGUES.map((l) => ({ key: l.key, label: l.label }))];

const LEAGUE_NAME: Record<string, string> = Object.fromEntries(LEAGUES.map((l) => [l.key, l.name]));

type Team = { n: string; s: string; c?: string };
export const TM: Record<string, Team> = {
  MCI: { n: "Man City", s: "MCI" }, ARS: { n: "Arsenal", s: "ARS" }, MUN: { n: "Man United", s: "MUN" }, CHE: { n: "Chelsea", s: "CHE" },
  LIV: { n: "Liverpool", s: "LIV" }, AVL: { n: "Aston Villa", s: "AVL" }, NEW: { n: "Newcastle", s: "NEW" }, TOT: { n: "Tottenham", s: "TOT" },
  RMA: { n: "Real Madrid", s: "RMA" }, BAR: { n: "Barcelona", s: "BAR" }, ATM: { n: "Atletico Madrid", s: "ATM" }, SEV: { n: "Sevilla", s: "SEV" },
  ATH: { n: "Athletic Club", s: "ATH" }, RSO: { n: "Real Sociedad", s: "RSO" }, BET: { n: "Real Betis", s: "BET", c: "#16a34a" },
  ROM: { n: "Roma", s: "ROM" }, LAZ: { n: "Lazio", s: "LAZ" }, JUV: { n: "Juventus", s: "JUV" }, NAP: { n: "Napoli", s: "NAP" },
  INT: { n: "Inter", s: "INT" }, ACM: { n: "AC Milan", s: "ACM" }, ATA: { n: "Atalanta", s: "ATA" }, FIO: { n: "Fiorentina", s: "FIO", c: "#7c3aed" },
  BAY: { n: "Bayern Munich", s: "BAY" }, BVB: { n: "Dortmund", s: "BVB" }, B04: { n: "Leverkusen", s: "B04" }, RBL: { n: "RB Leipzig", s: "RBL" },
  VFB: { n: "Stuttgart", s: "VFB" }, SGE: { n: "Frankfurt", s: "SGE" },
  OL: { n: "Lyon", s: "OL" }, ASM: { n: "Monaco", s: "ASM" }, PSG: { n: "PSG", s: "PSG" }, OM: { n: "Marseille", s: "OM" },
  LOSC: { n: "Lille", s: "LOSC" }, OGCN: { n: "Nice", s: "OGCN" },
  AJX: { n: "Ajax", s: "AJX", c: "#dc2626" }, POR: { n: "Porto", s: "POR", c: "#1d4ed8" }, BEN: { n: "Benfica", s: "BEN", c: "#dc2626" },
  FEN: { n: "Fenerbahçe", s: "FEN", c: "#1e3a8a" }, LEG: { n: "Legia Warszawa", s: "LEG", c: "#15803d" },
  LEE: { n: "Leeds United", s: "LEE", c: "#facc15" }, SUN: { n: "Sunderland", s: "SUN", c: "#dc2626" }, BUR: { n: "Burnley", s: "BUR", c: "#7f1d1d" },
  SHU: { n: "Sheffield United", s: "SHU", c: "#dc2626" }, WBA: { n: "West Brom", s: "WBA", c: "#1e3a8a" }, NOR: { n: "Norwich City", s: "NOR", c: "#ca8a04" },
  CAHN: { n: "CAHN", s: "CAHN", c: "#b91c1c" }, NDI: { n: "Nam Định", s: "NĐ", c: "#15803d" },
  HNFC: { n: "Hà Nội FC", s: "HN", c: "#6d28d9" }, TCV: { n: "Thể Công Viettel", s: "TCV", c: "#dc2626" },
  HAGL: { n: "Hoàng Anh Gia Lai", s: "HAGL", c: "#ca8a04" }, HPG: { n: "Hải Phòng", s: "HP", c: "#be123c" },
  BBD: { n: "Becamex Bình Dương", s: "BD", c: "#1d4ed8" }, THA: { n: "Đông Á Thanh Hóa", s: "TH", c: "#eab308" },
  NAS: { n: "Al Nassr", s: "NAS", c: "#eab308" }, HIL: { n: "Al Hilal", s: "HIL", c: "#1d4ed8" },
  ITT: { n: "Al Ittihad", s: "ITT", c: "#111827" }, AHL: { n: "Al Ahli", s: "AHL", c: "#047857" },
  YOK: { n: "Yokohama F. Marinos", s: "YFM", c: "#1d4ed8" }, ULS: { n: "Ulsan HD", s: "ULS", c: "#2563eb" },
  VIS: { n: "Vissel Kobe", s: "VIS", c: "#7f1d1d" }, KAW: { n: "Kawasaki Frontale", s: "KAW", c: "#0284c7" },
  URA: { n: "Urawa Reds", s: "URA", c: "#dc2626" }, KAS: { n: "Kashima Antlers", s: "KAS", c: "#9f1239" },
  JEO: { n: "Jeonbuk Hyundai", s: "JEO", c: "#15803d" }, POH: { n: "Pohang Steelers", s: "POH", c: "#dc2626" }, SEO: { n: "FC Seoul", s: "SEO", c: "#b91c1c" },
  VIE: { n: "Việt Nam", s: "VIE", c: "#dc2626" }, THL: { n: "Thái Lan", s: "THA", c: "#1d4ed8" }, IDN: { n: "Indonesia", s: "IDN", c: "#dc2626" },
  MAS: { n: "Malaysia", s: "MAS", c: "#1e3a8a" }, PHI: { n: "Philippines", s: "PHI", c: "#1d4ed8" }, SGP: { n: "Singapore", s: "SGP", c: "#dc2626" },
  BRA: { n: "Brazil", s: "BRA", c: "#facc15" }, ARG: { n: "Argentina", s: "ARG", c: "#38bdf8" }, FRA: { n: "Pháp", s: "FRA", c: "#1e3a8a" },
  GER: { n: "Đức", s: "GER", c: "#111827" }, ESP: { n: "Tây Ban Nha", s: "ESP", c: "#dc2626" }, ENG: { n: "Anh", s: "ENG", c: "#e5e7eb" },
  PRT: { n: "Bồ Đào Nha", s: "POR", c: "#15803d" }, NED: { n: "Hà Lan", s: "NED", c: "#f97316" }, ITA: { n: "Ý", s: "ITA", c: "#1d4ed8" },
  LAG: { n: "LA Galaxy", s: "LAG", c: "#1e3a8a" }, MIA: { n: "Inter Miami", s: "MIA", c: "#f472b6" }, LAFC: { n: "LAFC", s: "LAFC", c: "#111827" },
  SEA: { n: "Seattle Sounders", s: "SEA", c: "#16a34a" }, FLA: { n: "Flamengo", s: "FLA", c: "#dc2626" }, PAL: { n: "Palmeiras", s: "PAL", c: "#15803d" },
  COR: { n: "Corinthians", s: "COR", c: "#111827" }, SAO: { n: "São Paulo", s: "SAO", c: "#dc2626" },
  VLON: { n: "London Lions (Ảo)", s: "LON", c: "#dc2626" }, VMAD: { n: "Madrid Kings (Ảo)", s: "MAD", c: "#f8fafc" },
  VMIL: { n: "Milano Stars (Ảo)", s: "MIL", c: "#111827" }, VPAR: { n: "Paris Royals (Ảo)", s: "PAR", c: "#1d4ed8" },
};

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Tính kèo chấp mặc định từ tỷ lệ 1X2. */
export function defaultLine(ph: number, pa: number) {
  return ph < pa ? -(ph < 1.7 ? 1 : ph < 2.1 ? 0.5 : 0.25) : pa < 1.7 ? 1 : pa < 2.1 ? 0.5 : 0.25;
}

let seq = 0;
function M(league: LeagueKey, h: string, a: string, status: PMatch["status"], o: Partial<PMatch> & { p?: [number, number, number] } = {}): PMatch {
  const i = seq++;
  const H = TM[h], A = TM[a];
  const [ph, pd, pa] = o.p ?? [2.1 + (i % 5) * 0.2, 3.3 + (i % 3) * 0.15, 3.2 - (i % 4) * 0.25];
  const line = defaultLine(ph, pa);
  const { p: _p, ...rest } = o;
  void _p;
  return {
    id: `m${i}`,
    league: LEAGUE_NAME[league],
    leagueKey: league,
    home: H.n, away: A.n, homeShort: H.s, awayShort: A.s, homeLogo: H.s, awayLogo: A.s, homeColor: H.c, awayColor: A.c,
    status,
    score: [0, 0],
    corners: [0, 0],
    yellow: [0, 0],
    odds: { home: r2(ph), draw: r2(pd), away: r2(pa) },
    hdp: { line, home: r2(1.85 + (i % 3) * 0.04), away: r2(1.97 - (i % 3) * 0.04) },
    ou: { line: i % 3 === 0 ? 3 : 2.5, over: r2(1.82 + (i % 4) * 0.04), under: r2(2.02 - (i % 4) * 0.04) },
    extra: 24,
    ...rest,
  };
}

export const initialMatches: PMatch[] = [
  // ===== Đang diễn ra (LIVE) =====
  M("seriea", "ROM", "LAZ", "live", { minute: 42, score: [0, 1], corners: [3, 2], yellow: [1, 1], p: [3.2, 2.6, 1.8], hdp: { line: 0.5, home: 1.95, away: 1.95 }, ou: { line: 1.5, over: 1.7, under: 2.1 } }),
  M("epl", "MCI", "ARS", "live", { minute: 64, score: [2, 1], corners: [5, 2], yellow: [1, 2], p: [1.45, 4.2, 6.5], ou: { line: 3.5, over: 1.88, under: 2.02 } }),
  M("laliga", "RMA", "BAR", "live", { minute: 71, score: [1, 1], corners: [4, 4], yellow: [2, 1], p: [2.6, 2.9, 2.85] }),
  M("bundesliga", "BAY", "BVB", "live", { minute: 55, score: [1, 0], corners: [6, 1], yellow: [0, 2], p: [1.35, 5.0, 8.0] }),
  M("ligue1", "OL", "ASM", "live", { minute: 23, score: [0, 0], corners: [1, 2], yellow: [0, 0], p: [2.5, 3.2, 2.75] }),
  M("asia", "NAS", "HIL", "live", { minute: 78, score: [2, 2], corners: [5, 6], yellow: [3, 2], p: [3.4, 2.4, 2.9], locked: "VAR Check" }),
  M("epl", "MUN", "CHE", "live", { minute: 81, score: [1, 0], corners: [4, 5], yellow: [2, 3], p: [1.3, 4.6, 11.0], ou: { line: 1.5, over: 2.4, under: 1.55 } }),
  M("championship", "LEE", "SUN", "live", { minute: 36, score: [1, 0], corners: [4, 1], yellow: [1, 0], p: [1.75, 3.6, 4.6] }),
  M("aff", "VIE", "THL", "live", { minute: 58, score: [1, 1], corners: [3, 5], yellow: [2, 1], p: [2.7, 2.8, 2.7] }),
  M("j1", "VIS", "KAW", "live", { minute: 12, score: [0, 0], corners: [1, 0], yellow: [0, 0], p: [2.2, 3.3, 3.1] }),
  M("mls", "LAG", "MIA", "live", { minute: 67, score: [2, 3], corners: [3, 6], yellow: [2, 2], p: [3.6, 3.9, 1.9], ou: { line: 5.5, over: 1.95, under: 1.85 } }),
  M("uel", "MUN", "POR", "live", { minute: 49, score: [0, 0], corners: [2, 2], yellow: [1, 1], p: [2.1, 3.4, 3.4] }),
  M("virtual", "VLON", "VMAD", "live", { kind: "virtual", minute: 14, score: [1, 1], p: [2.4, 3.1, 2.8] }),
  M("virtual", "VMIL", "VPAR", "upcoming", { kind: "virtual", kickoff: "03:40", day: 0, p: [2.2, 3.2, 3.0] }),
  // ===== Sắp diễn ra =====
  M("vleague", "CAHN", "NDI", "upcoming", { kickoff: "19:15", day: 0, p: [2.05, 3.1, 3.26] }),
  M("epl", "NEW", "TOT", "upcoming", { kickoff: "22:00", day: 0, p: [2.0, 3.6, 3.5] }),
  M("vncup", "TCV", "BBD", "upcoming", { kickoff: "18:00", day: 0, p: [1.85, 3.2, 4.1] }),
  M("aff", "IDN", "MAS", "upcoming", { kickoff: "19:30", day: 0, p: [2.1, 3.2, 3.4] }),
  M("championship", "BUR", "SHU", "upcoming", { kickoff: "22:00", day: 0, p: [1.95, 3.4, 3.9] }),
  M("vleague", "HNFC", "TCV", "upcoming", { kickoff: "19:15", day: 1, p: [2.3, 3.0, 2.9] }),
  M("seriea", "JUV", "NAP", "upcoming", { kickoff: "02:45", day: 1, p: [2.4, 3.1, 3.0] }),
  M("laliga", "ATM", "SEV", "upcoming", { kickoff: "03:00", day: 1, p: [1.6, 3.9, 5.6] }),
  M("bundesliga", "B04", "RBL", "upcoming", { kickoff: "21:30", day: 1, p: [1.9, 3.7, 3.8] }),
  M("facup", "ARS", "WBA", "upcoming", { kickoff: "21:00", day: 1, p: [1.25, 6.0, 11.0] }),
  M("k1", "ULS", "JEO", "upcoming", { kickoff: "12:00", day: 1, p: [2.25, 3.2, 3.1] }),
  M("j1", "URA", "KAS", "upcoming", { kickoff: "12:00", day: 1, p: [2.4, 3.2, 2.85] }),
  M("aff", "PHI", "SGP", "upcoming", { kickoff: "19:30", day: 1, p: [2.6, 3.1, 2.7] }),
  M("asia", "ITT", "AHL", "upcoming", { kickoff: "00:00", day: 2, p: [2.2, 3.4, 3.0] }),
  M("ligue1", "PSG", "OM", "upcoming", { kickoff: "02:45", day: 2, p: [1.4, 4.8, 7.0] }),
  M("vleague", "HAGL", "HPG", "upcoming", { kickoff: "17:00", day: 2, p: [2.6, 3.0, 2.6] }),
  M("ucl", "INT", "LIV", "upcoming", { kickoff: "03:00", day: 2, p: [2.7, 3.4, 2.5] }),
  M("uecl", "CHE", "FIO", "upcoming", { kickoff: "03:00", day: 2, p: [1.55, 4.2, 5.6] }),
  M("afccl", "HIL", "ULS", "upcoming", { kickoff: "01:00", day: 2, p: [1.5, 4.3, 6.0] }),
  M("mls", "LAFC", "SEA", "upcoming", { kickoff: "09:30", day: 2, p: [1.9, 3.7, 3.8] }),
  M("brasileirao", "FLA", "PAL", "upcoming", { kickoff: "07:00", day: 2, p: [2.3, 3.2, 3.1] }),
  M("seriea", "INT", "ACM", "upcoming", { kickoff: "02:45", day: 3, p: [1.95, 3.5, 3.9] }),
  M("ucl", "RMA", "MCI", "upcoming", { kickoff: "03:00", day: 3, p: [2.45, 3.6, 2.7] }),
  M("ucl", "BAY", "PSG", "upcoming", { kickoff: "03:00", day: 3, p: [2.1, 3.7, 3.2] }),
  M("epl", "LIV", "AVL", "upcoming", { kickoff: "23:30", day: 3, p: [1.5, 4.4, 6.0] }),
  M("uel", "AJX", "BEN", "upcoming", { kickoff: "00:45", day: 3, p: [2.5, 3.5, 2.7] }),
  M("unl", "PRT", "ESP", "upcoming", { kickoff: "02:45", day: 3, p: [2.9, 3.2, 2.5] }),
  M("brasileirao", "COR", "SAO", "upcoming", { kickoff: "06:00", day: 3, p: [2.3, 3.1, 3.2] }),
  // ===== Đã kết thúc =====
  M("laliga", "ATH", "RSO", "finished", { score: [2, 1], corners: [7, 3], yellow: [2, 3] }),
  M("bundesliga", "VFB", "SGE", "finished", { score: [3, 3], corners: [5, 5], yellow: [1, 2] }),
  M("ligue1", "LOSC", "OGCN", "finished", { score: [1, 0], corners: [4, 6], yellow: [3, 1] }),
  M("seriea", "ATA", "ACM", "finished", { score: [2, 2], corners: [6, 4], yellow: [2, 2] }),
  M("vleague", "THA", "BBD", "finished", { score: [1, 2], corners: [3, 4], yellow: [2, 1] }),
  M("worldcup", "BRA", "GER", "finished", { score: [2, 1], corners: [6, 3], yellow: [2, 3] }),
  M("worldcup", "ARG", "FRA", "finished", { score: [1, 1], corners: [4, 5], yellow: [3, 2] }),
  M("unl", "NED", "ITA", "finished", { score: [2, 0], corners: [7, 2], yellow: [1, 3] }),
  M("uecl", "BET", "LEG", "finished", { score: [3, 1], corners: [8, 2], yellow: [1, 2] }),
  M("uel", "FEN", "ROM", "finished", { score: [1, 1], corners: [4, 4], yellow: [4, 3] }),
];

/** Kèo phụ mặc định (phạt góc, thẻ phạt, tỷ số chính xác, hiệp 1). */
export function defaultMarkets(m: PMatch): Market[] {
  const k = Number(m.id.replace(/\D/g, "").slice(-4)) || 0;
  const v = (b: number, j: number) => r2(b + (((k + j) * 7) % 9) / 20);
  const mk = (id: string, name: string, picks: [string, number][]): Market => ({ id, name, picks: picks.map(([label, odd], i) => ({ id: `${id}-${i}`, label, odd })) });
  return [
    mk("corners", "Phạt góc Tài/Xỉu", [["Tài 9.5", v(1.8, 1)], ["Xỉu 9.5", v(1.8, 2)]]),
    mk("cards", "Thẻ phạt Tài/Xỉu", [["Tài 4.5", v(1.85, 3)], ["Xỉu 4.5", v(1.75, 4)]]),
    mk("h1", "Hiệp 1 – 1X2", [["1", r2(m.odds.home + 0.9)], ["X", r2(2.1 + (k % 3) / 10)], ["2", r2(m.odds.away + 1.1)]]),
    mk("cs", "Tỷ số chính xác", ["1-0", "2-1", "2-0", "1-1", "0-0", "0-1", "1-2", "0-2"].map((s, j) => [s, r2(6 + ((k + j * 3) % 8) * 1.5)] as [string, number])),
  ];
}
/** Kèo phụ đang dùng của trận: của Admin nếu đã chỉnh, nếu không là mặc định. */
export const getMarkets = (m: PMatch): Market[] => m.markets ?? defaultMarkets(m);
/** Giữ tương thích: kèo phụ dạng cũ. */
export function extraMarkets(m: PMatch) {
  return getMarkets(m).map((g) => ({ market: g.name, picks: g.picks.map((p) => ({ label: p.label, odd: p.odd })) }));
}
export const extraCount = (m: PMatch) => getMarkets(m).reduce((s, g) => s + g.picks.length, 0);

const sgnTxt = (n: number) => (n > 0 ? `+${n}` : `${n}`);
/**
 * Tỷ lệ hiện hành của một lựa chọn (dùng ở máy chủ khi nhận phiếu).
 * Trả về số tỷ lệ, "locked" nếu kèo đang khóa, hoặc null nếu kèo không tồn tại.
 */
export function currentOdd(m: PMatch, market: string, pick: string): number | "locked" | null {
  if (m.locked || m.status === "finished") return "locked";
  const L = m.mainLocks ?? {};
  if (market === "Kèo 1X2") {
    if (L.x12) return "locked";
    return pick === `${m.home} thắng` ? m.odds.home : pick === "Hòa" ? m.odds.draw : pick === `${m.away} thắng` ? m.odds.away : null;
  }
  if (market === "Kèo Châu Á") {
    if (L.hdp) return "locked";
    return pick === `${m.home} ${sgnTxt(m.hdp.line)}` ? m.hdp.home : pick === `${m.away} ${sgnTxt(-m.hdp.line)}` ? m.hdp.away : null;
  }
  if (market === "Tài/Xỉu") {
    if (L.ou) return "locked";
    return pick === `Tài ${m.ou.line}` ? m.ou.over : pick === `Xỉu ${m.ou.line}` ? m.ou.under : null;
  }
  const g = getMarkets(m).find((x) => x.name === market);
  if (!g) return null;
  if (g.locked) return "locked";
  const p = g.picks.find((x) => x.label === pick);
  if (!p) return null;
  return p.locked ? "locked" : p.odd;
}

// Mốc thời gian lấy một lần khi tải trang (Next không cho đọc Date.now() lúc render).
const LOAD_TIME = Date.now();
function vnDate(offset: number) {
  const d = new Date(LOAD_TIME + 7 * 3600_000 + offset * 86400_000);
  return { dd: d.getUTCDate(), mm: d.getUTCMonth() + 1, wd: d.getUTCDay() };
}
const WD = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
/** Nhãn cho một ngày bất kỳ tính từ hôm nay (0 = hôm nay). */
export function dayInfo(day: number) {
  const { dd, mm, wd } = vnDate(day);
  return { day, label: day === 0 ? "Hôm nay" : day === 1 ? "Ngày mai" : day === -1 ? "Hôm qua" : WD[wd], date: `${String(dd).padStart(2, "0")}/${String(mm).padStart(2, "0")}` };
}
/** Lịch 7 ngày tới cho thanh chọn ngày. */
export const CALENDAR_DAYS = [0, 1, 2, 3, 4, 5, 6].map(dayInfo);

/** Ngày hôm nay (giờ Việt Nam) dạng YYYY-MM-DD, cộng thêm offset ngày. */
export function vnIso(offset = 0) {
  return new Date(LOAD_TIME + 7 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);
}
/** Số ngày từ hôm nay đến trận: ưu tiên ngày cố định Admin chọn, nếu không dùng day của dữ liệu mẫu. */
export function matchDay(m: Pick<PMatch, "date" | "day">): number {
  if (m.date && /^\d{4}-\d{2}-\d{2}$/.test(m.date)) return Math.round((Date.parse(m.date) - Date.parse(vnIso(0))) / 86400_000);
  return m.day ?? 0;
}

export const fmt = (n: number) => n.toLocaleString("vi-VN");
export const odd = (n: number) => n.toFixed(2);

/** Phút LIVE hiện tại: tự tăng theo thời gian thực kể từ lần Admin cập nhật phút. */
export function liveMinute(m: PMatch, now: number): number | undefined {
  if (m.status !== "live") return m.minute;
  const base = m.minute ?? 0;
  if (!m.minuteAt) return base;
  const cap = m.kind === "virtual" ? 20 : 120;
  return Math.min(cap, base + Math.max(0, Math.floor((now - m.minuteAt) / 60000)));
}

const q4 = (x: number) => Math.round(x * 4) / 4;
/** Sinh nhanh bộ 20 kèo phụ cho 1 trận (tỷ lệ gợi ý từ kèo chính; Admin chỉnh lại được). */
export function generateExtras(m: PMatch): Market[] {
  const homeFav = m.odds.home <= m.odds.away;
  const fav = Math.min(m.odds.home, m.odds.away);
  const pair = (p: number): [number, number] => { const a = Math.max(1.05, r2(p)); return [a, Math.max(1.05, r2(1 / Math.max(0.05, 1.05 - 1 / a)))]; };
  const mk = (id: string, name: string, picks: [string, number][]): Market => ({ id, name, picks: picks.map(([label, o], i) => ({ id: `${id}-${i}`, label, odd: o })) });
  const ou = (id: string, title: string, line: number, pOver: number) => { const [o, u] = pair(pOver); return mk(id, `${title} ${line}`, [[`Tài ${line}`, o], [`Xỉu ${line}`, u]]); };
  const hdp = (id: string, line: number, ph: number) => { const [h, a] = pair(ph); return mk(id, `Châu Á phụ ${sgnTxt(line)}`, [[`${m.home} ${sgnTxt(line)}`, h], [`${m.away} ${sgnTxt(-line)}`, a]]); };
  const [bY, bN] = pair(1.8 + (fav < 1.6 ? 0.2 : 0));
  const [ev, od] = pair(1.9);
  const [dH, dA] = pair(homeFav ? 1.5 : 2.6);
  const dc = (a: number, b: number) => r2(Math.max(1.05, (1 / (1 / a + 1 / b)) * 1.05));
  return [
    ou("cor85", "Phạt góc Tài/Xỉu", 8.5, 1.75), ou("cor95", "Phạt góc Tài/Xỉu", 9.5, 1.9), ou("cor105", "Phạt góc Tài/Xỉu", 10.5, 2.15),
    ou("card35", "Thẻ phạt Tài/Xỉu", 3.5, 1.8), ou("card45", "Thẻ phạt Tài/Xỉu", 4.5, 2.1),
    ou("ou15", "Tài/Xỉu", 1.5, 1.35), ou("ou35", "Tài/Xỉu", 3.5, 2.6), ou("ou45", "Tài/Xỉu", 4.5, 4.2),
    hdp("ahm", q4(m.hdp.line - 0.5), 2.3), hdp("ahp", q4(m.hdp.line + 0.5), 1.55),
    mk("btts", "Hai đội ghi bàn", [["Có", bY], ["Không", bN]]),
    mk("oe", "Chẵn/Lẻ tổng bàn", [["Chẵn", ev], ["Lẻ", od]]),
    mk("dc", "Cơ hội kép", [["1X", dc(m.odds.home, m.odds.draw)], ["12", dc(m.odds.home, m.odds.away)], ["X2", dc(m.odds.draw, m.odds.away)]]),
    mk("dnb", "Hòa hoàn tiền", [[m.home, dH], [m.away, dA]]),
    ou("h05", "Bàn thắng đội nhà Tài/Xỉu", 0.5, homeFav ? 1.25 : 1.6), ou("h15", "Bàn thắng đội nhà Tài/Xỉu", 1.5, homeFav ? 1.9 : 3.0),
    ou("a05", "Bàn thắng đội khách Tài/Xỉu", 0.5, homeFav ? 1.6 : 1.25), ou("a15", "Bàn thắng đội khách Tài/Xỉu", 1.5, homeFav ? 3.0 : 1.9),
    mk("h1", "Hiệp 1 – 1X2", [["1", r2(m.odds.home + 0.9)], ["X", 2.1], ["2", r2(m.odds.away + 1.1)]]),
    mk("cs", "Tỷ số chính xác", ["1-0", "2-1", "2-0", "1-1", "0-0", "0-1", "1-2", "0-2"].map((x, j) => [x, r2(6 + (j % 4) * 1.5 + (x === "0-0" || x === "1-1" ? 0.5 : 0))] as [string, number])),
  ];
}
