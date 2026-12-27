// Dữ liệu minh họa cho khu Dự đoán (điểm ảo, không dùng tiền thật).
export type Odds1x2 = { home: number; draw: number; away: number };
export type LeagueKey = "ucl" | "epl" | "laliga" | "seriea" | "bundesliga" | "ligue1" | "vleague" | "asia";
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
  day?: number; // 0 = hôm nay, 1 = ngày mai...
  score: [number, number];
  corners: [number, number];
  yellow: [number, number];
  odds: Odds1x2;
  hdp: { line: number; home: number; away: number };
  ou: { line: number; over: number; under: number };
  extra: number;
  locked?: string;
};

/** Bộ lọc giải đấu (thanh cuộn ngang). */
export const LEAGUE_FILTERS: { key: "all" | LeagueKey; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "ucl", label: "Cúp C1 (UCL)" },
  { key: "epl", label: "Ngoại hạng Anh" },
  { key: "laliga", label: "La Liga" },
  { key: "seriea", label: "Serie A" },
  { key: "bundesliga", label: "Bundesliga" },
  { key: "ligue1", label: "Ligue 1" },
  { key: "vleague", label: "V-League 1" },
  { key: "asia", label: "Châu Á & Quốc tế" },
];

const LEAGUE_NAME: Record<LeagueKey, string> = {
  ucl: "UEFA CHAMPIONS LEAGUE",
  epl: "NGOẠI HẠNG ANH",
  laliga: "LA LIGA",
  seriea: "SERIE A",
  bundesliga: "BUNDESLIGA",
  ligue1: "LIGUE 1",
  vleague: "V-LEAGUE 1",
  asia: "SAUDI PRO LEAGUE",
};

type Team = { n: string; s: string; c?: string };
const TM: Record<string, Team> = {
  MCI: { n: "Man City", s: "MCI" }, ARS: { n: "Arsenal", s: "ARS" }, MUN: { n: "Man United", s: "MUN" }, CHE: { n: "Chelsea", s: "CHE" },
  LIV: { n: "Liverpool", s: "LIV" }, AVL: { n: "Aston Villa", s: "AVL" }, NEW: { n: "Newcastle", s: "NEW" }, TOT: { n: "Tottenham", s: "TOT" },
  RMA: { n: "Real Madrid", s: "RMA" }, BAR: { n: "Barcelona", s: "BAR" }, ATM: { n: "Atletico Madrid", s: "ATM" }, SEV: { n: "Sevilla", s: "SEV" },
  ATH: { n: "Athletic Club", s: "ATH" }, RSO: { n: "Real Sociedad", s: "RSO" },
  ROM: { n: "Roma", s: "ROM" }, LAZ: { n: "Lazio", s: "LAZ" }, JUV: { n: "Juventus", s: "JUV" }, NAP: { n: "Napoli", s: "NAP" },
  INT: { n: "Inter", s: "INT" }, ACM: { n: "AC Milan", s: "ACM" }, ATA: { n: "Atalanta", s: "ATA" },
  BAY: { n: "Bayern Munich", s: "BAY" }, BVB: { n: "Dortmund", s: "BVB" }, B04: { n: "Leverkusen", s: "B04" }, RBL: { n: "RB Leipzig", s: "RBL" },
  VFB: { n: "Stuttgart", s: "VFB" }, SGE: { n: "Frankfurt", s: "SGE" },
  OL: { n: "Lyon", s: "OL" }, ASM: { n: "Monaco", s: "ASM" }, PSG: { n: "PSG", s: "PSG" }, OM: { n: "Marseille", s: "OM" },
  LOSC: { n: "Lille", s: "LOSC" }, OGCN: { n: "Nice", s: "OGCN" },
  CAHN: { n: "CAHN", s: "CAHN", c: "#b91c1c" }, NDI: { n: "Nam Định", s: "NĐ", c: "#15803d" },
  HNFC: { n: "Hà Nội FC", s: "HN", c: "#6d28d9" }, TCV: { n: "Thể Công Viettel", s: "TCV", c: "#dc2626" },
  HAGL: { n: "Hoàng Anh Gia Lai", s: "HAGL", c: "#ca8a04" }, HPG: { n: "Hải Phòng", s: "HP", c: "#be123c" },
  NAS: { n: "Al Nassr", s: "NAS", c: "#eab308" }, HIL: { n: "Al Hilal", s: "HIL", c: "#1d4ed8" },
  ITT: { n: "Al Ittihad", s: "ITT", c: "#111827" }, AHL: { n: "Al Ahli", s: "AHL", c: "#047857" },
};

const r2 = (x: number) => Math.round(x * 100) / 100;
let seq = 0;
function M(league: LeagueKey, h: string, a: string, status: PMatch["status"], o: Partial<PMatch> & { p?: [number, number, number] } = {}): PMatch {
  const i = seq++;
  const H = TM[h], A = TM[a];
  const [ph, pd, pa] = o.p ?? [2.1 + (i % 5) * 0.2, 3.3 + (i % 3) * 0.15, 3.2 - (i % 4) * 0.25];
  const line = ph < pa ? -(ph < 1.7 ? 1 : ph < 2.1 ? 0.5 : 0.25) : pa < 1.7 ? 1 : pa < 2.1 ? 0.5 : 0.25;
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
  // Đang diễn ra
  M("seriea", "ROM", "LAZ", "live", { minute: 42, score: [0, 1], corners: [3, 2], yellow: [1, 1], p: [3.2, 2.6, 1.8], hdp: { line: 0.5, home: 1.95, away: 1.95 }, ou: { line: 1.5, over: 1.7, under: 2.1 } }),
  M("epl", "MCI", "ARS", "live", { minute: 64, score: [2, 1], corners: [5, 2], yellow: [1, 2], p: [1.45, 4.2, 6.5], ou: { line: 3.5, over: 1.88, under: 2.02 } }),
  M("laliga", "RMA", "BAR", "live", { minute: 71, score: [1, 1], corners: [4, 4], yellow: [2, 1], p: [2.6, 2.9, 2.85] }),
  M("bundesliga", "BAY", "BVB", "live", { minute: 55, score: [1, 0], corners: [6, 1], yellow: [0, 2], p: [1.35, 5.0, 8.0] }),
  M("ligue1", "OL", "ASM", "live", { minute: 23, score: [0, 0], corners: [1, 2], yellow: [0, 0], p: [2.5, 3.2, 2.75] }),
  M("asia", "NAS", "HIL", "live", { minute: 78, score: [2, 2], corners: [5, 6], yellow: [3, 2], p: [3.4, 2.4, 2.9], locked: "VAR Check" }),
  M("epl", "MUN", "CHE", "live", { minute: 81, score: [1, 0], corners: [4, 5], yellow: [2, 3], p: [1.3, 4.6, 11.0], ou: { line: 1.5, over: 2.4, under: 1.55 } }),
  // Sắp diễn ra
  M("vleague", "CAHN", "NDI", "upcoming", { kickoff: "19:15", day: 0, p: [2.05, 3.1, 3.26] }),
  M("epl", "NEW", "TOT", "upcoming", { kickoff: "22:00", day: 0, p: [2.0, 3.6, 3.5] }),
  M("vleague", "HNFC", "TCV", "upcoming", { kickoff: "19:15", day: 1, p: [2.3, 3.0, 2.9] }),
  M("seriea", "JUV", "NAP", "upcoming", { kickoff: "02:45", day: 1, p: [2.4, 3.1, 3.0] }),
  M("laliga", "ATM", "SEV", "upcoming", { kickoff: "03:00", day: 1, p: [1.6, 3.9, 5.6] }),
  M("bundesliga", "B04", "RBL", "upcoming", { kickoff: "21:30", day: 1, p: [1.9, 3.7, 3.8] }),
  M("asia", "ITT", "AHL", "upcoming", { kickoff: "00:00", day: 2, p: [2.2, 3.4, 3.0] }),
  M("ligue1", "PSG", "OM", "upcoming", { kickoff: "02:45", day: 2, p: [1.4, 4.8, 7.0] }),
  M("vleague", "HAGL", "HPG", "upcoming", { kickoff: "17:00", day: 2, p: [2.6, 3.0, 2.6] }),
  M("ucl", "INT", "LIV", "upcoming", { kickoff: "03:00", day: 2, p: [2.7, 3.4, 2.5] }),
  M("seriea", "INT", "ACM", "upcoming", { kickoff: "02:45", day: 3, p: [1.95, 3.5, 3.9] }),
  M("ucl", "RMA", "MCI", "upcoming", { kickoff: "03:00", day: 3, p: [2.45, 3.6, 2.7] }),
  M("epl", "LIV", "AVL", "upcoming", { kickoff: "23:30", day: 3, p: [1.5, 4.4, 6.0] }),
  // Đã kết thúc
  M("laliga", "ATH", "RSO", "finished", { score: [2, 1], corners: [7, 3], yellow: [2, 3] }),
  M("bundesliga", "VFB", "SGE", "finished", { score: [3, 3], corners: [5, 5], yellow: [1, 2] }),
  M("ligue1", "LOSC", "OGCN", "finished", { score: [1, 0], corners: [4, 6], yellow: [3, 1] }),
  M("seriea", "ATA", "ACM", "finished", { score: [2, 2], corners: [6, 4], yellow: [2, 2] }),
];

/** Kèo phụ minh họa (phạt góc, thẻ phạt, tỷ số chính xác, hiệp 1). */
export function extraMarkets(m: PMatch) {
  const k = Number(m.id.slice(1)) || 0;
  const v = (b: number, j: number) => r2(b + (((k + j) * 7) % 9) / 20);
  return [
    { market: "Phạt góc Tài/Xỉu", picks: [{ label: "Tài 9.5", odd: v(1.8, 1) }, { label: "Xỉu 9.5", odd: v(1.8, 2) }] },
    { market: "Thẻ phạt Tài/Xỉu", picks: [{ label: "Tài 4.5", odd: v(1.85, 3) }, { label: "Xỉu 4.5", odd: v(1.75, 4) }] },
    { market: "Hiệp 1 – 1X2", picks: [{ label: "1", odd: r2(m.odds.home + 0.9) }, { label: "X", odd: r2(2.1 + (k % 3) / 10) }, { label: "2", odd: r2(m.odds.away + 1.1) }] },
    { market: "Tỷ số chính xác", picks: ["1-0", "2-1", "2-0", "1-1", "0-0", "0-1", "1-2", "0-2"].map((s, j) => ({ label: s, odd: r2(6 + ((k + j * 3) % 8) * 1.5) })) },
  ];
}

function vnDate(offset: number) {
  const d = new Date(Date.now() + 7 * 3600_000 + offset * 86400_000);
  return { dd: d.getUTCDate(), mm: d.getUTCMonth() + 1, wd: d.getUTCDay() };
}
const WD = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
export const CALENDAR_DAYS = [0, 1, 2, 3].map((day) => {
  const { dd, mm, wd } = vnDate(day);
  return { day, label: day === 0 ? "Hôm nay" : day === 1 ? "Ngày mai" : WD[wd], date: `${String(dd).padStart(2, "0")}/${String(mm).padStart(2, "0")}` };
});

export const fmt = (n: number) => n.toLocaleString("vi-VN");
export const odd = (n: number) => n.toFixed(2);
