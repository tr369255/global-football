// Dữ liệu minh họa cho khu Dự đoán (điểm ảo, không dùng tiền thật).
export type Odds1x2 = { home: number; draw: number; away: number };
export type PMatch = {
  id: string;
  league: string;
  home: string;
  away: string;
  homeShort: string;
  awayShort: string;
  homeLogo: string;
  awayLogo: string;
  status: "live" | "upcoming" | "finished";
  minute?: number;
  kickoff?: string; // "23:30"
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

const T = (n: string, s: string, l: string) => ({ n, s, l });
const teams = [
  T("Man City", "MCI", "🔵"), T("Arsenal", "ARS", "🔴"), T("Real Madrid", "RMA", "⚪"), T("Barcelona", "BAR", "🔷"),
  T("Inter", "INT", "⚫"), T("AC Milan", "ACM", "🟥"), T("Bayern", "BAY", "🟥"), T("Dortmund", "BVB", "🟡"),
  T("PSG", "PSG", "🔵"), T("Marseille", "OM", "⚪"), T("Liverpool", "LIV", "🔴"), T("Chelsea", "CHE", "🔵"),
  T("Atletico", "ATM", "🔴"), T("Sevilla", "SEV", "⚪"), T("Juventus", "JUV", "⚫"), T("Napoli", "NAP", "🔵"),
  T("Leipzig", "RBL", "⚪"), T("Leverkusen", "B04", "🔴"), T("Tottenham", "TOT", "⚪"), T("Newcastle", "NEW", "⚫"),
  T("Roma", "ROM", "🟠"), T("Lazio", "LAZ", "🔷"), T("Lyon", "OL", "🔵"), T("Monaco", "ASM", "🔴"),
];
const leaguesFor = ["PREMIER LEAGUE", "LA LIGA", "SERIE A", "BUNDESLIGA", "LIGUE 1"];

function pair(i: number) {
  const a = teams[(i * 2) % teams.length];
  const b = teams[(i * 2 + 1) % teams.length];
  return { a, b };
}
const r2 = (x: number) => Math.round(x * 100) / 100;

function build(i: number, status: PMatch["status"], extra: Partial<PMatch> = {}): PMatch {
  const { a, b } = pair(i);
  const base = 1.3 + ((i * 37) % 30) / 10;
  return {
    id: `m${i}`,
    league: leaguesFor[i % leaguesFor.length],
    home: a.n, away: b.n, homeShort: a.s, awayShort: b.s, homeLogo: a.l, awayLogo: b.l,
    status,
    score: [0, 0],
    corners: [0, 0],
    yellow: [0, 0],
    odds: { home: r2(base), draw: r2(3.2 + (i % 5) / 5), away: r2(1.4 + ((i * 53) % 50) / 10) },
    hdp: { line: -0.75 + (i % 4) * 0.25, home: 1.92, away: 1.85 },
    ou: { line: 2.5 + (i % 2), over: 1.88, under: 2.02 },
    extra: 30 + ((i * 7) % 20),
    ...extra,
  };
}

export const initialMatches: PMatch[] = [
  build(0, "live", { minute: 64, score: [2, 1], corners: [5, 2], yellow: [1, 2], odds: { home: 1.45, draw: 4.2, away: 6.5 }, hdp: { line: -0.75, home: 1.92, away: 1.85 }, ou: { line: 3.5, over: 1.88, under: 2.02 }, extra: 45 }),
  build(1, "live", { minute: 71, score: [1, 1], corners: [3, 4], yellow: [2, 1], locked: "VAR Check" }),
  build(2, "live", { minute: 32, score: [0, 0], corners: [2, 1], yellow: [0, 1] }),
  build(3, "live", { minute: 55, score: [1, 0], corners: [4, 3], yellow: [1, 1] }),
  build(4, "live", { minute: 12, score: [0, 1], corners: [1, 0], yellow: [0, 0] }),
  build(5, "live", { minute: 81, score: [3, 2], corners: [6, 5], yellow: [3, 2] }),
  build(6, "live", { minute: 44, score: [1, 1], corners: [2, 2], yellow: [1, 0] }),
  build(7, "live", { minute: 67, score: [2, 0], corners: [7, 1], yellow: [0, 2] }),
  build(8, "live", { minute: 23, score: [0, 0], corners: [0, 2], yellow: [0, 0] }),
  build(9, "live", { minute: 89, score: [1, 2], corners: [5, 6], yellow: [2, 3] }),
  build(10, "live", { minute: 38, score: [0, 1], corners: [3, 1], yellow: [1, 0] }),
  build(11, "live", { minute: 59, score: [2, 2], corners: [4, 4], yellow: [1, 1] }),
  { ...build(12, "upcoming", { kickoff: "23:30", day: 0 }), home: "Liverpool", away: "Chelsea", homeShort: "LIV", awayShort: "CHE", homeLogo: "🔴", awayLogo: "🔵", odds: { home: 1.75, draw: 3.8, away: 4.5 }, extra: 38 },
  build(13, "upcoming", { kickoff: "21:00", day: 0 }),
  build(14, "upcoming", { kickoff: "02:45", day: 1 }),
  build(15, "upcoming", { kickoff: "19:30", day: 1 }),
  build(16, "upcoming", { kickoff: "22:00", day: 1 }),
  build(17, "upcoming", { kickoff: "00:30", day: 2 }),
  build(18, "upcoming", { kickoff: "03:00", day: 2 }),
  build(19, "upcoming", { kickoff: "20:45", day: 3 }),
  build(20, "upcoming", { kickoff: "23:00", day: 3 }),
  build(21, "finished", { score: [3, 1], corners: [8, 2], yellow: [1, 3] }),
  build(22, "finished", { score: [0, 0], corners: [4, 5], yellow: [2, 2] }),
  build(23, "finished", { score: [2, 3], corners: [6, 3], yellow: [3, 1] }),
];

export const CALENDAR_DAYS = [
  { day: 0, label: "Hôm nay", date: "27/12" },
  { day: 1, label: "Ngày mai", date: "28/12" },
  { day: 2, label: "Thứ 3", date: "29/12" },
  { day: 3, label: "Thứ 4", date: "30/12" },
];

export const fmt = (n: number) => n.toLocaleString("en-US");
export const odd = (n: number) => n.toFixed(2);
