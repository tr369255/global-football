// Dữ liệu bóng đá mẫu (mock), sinh cố định theo seed để mọi trang hiển thị nhất quán.

export type League = { slug: string; name: string; country: string; flag: string; color: string };
export type Team = { slug: string; name: string; short: string; league: string; city: string; stadium: string; founded: number; coach: string; color: string };
export type Player = { slug: string; name: string; team: string; position: "GK" | "DF" | "MF" | "FW"; number: number; nationality: string; age: number; rating: number; goals: number; assists: number; appearances: number };
export type MatchEvent = { minute: number; team: "home" | "away"; type: "goal" | "yellow" | "red"; player: string };
export type MatchStats = { possession: [number, number]; shots: [number, number]; shotsOnTarget: [number, number]; corners: [number, number]; fouls: [number, number]; yellow: [number, number]; red: [number, number] };
export type Match = {
  id: string; league: string; round: number; date: string; kickoff: string;
  home: string; away: string; status: "finished" | "live" | "scheduled";
  minute: number | null; homeScore: number | null; awayScore: number | null;
  events: MatchEvent[]; stats: MatchStats | null; venue: string;
};
export type News = { slug: string; title: string; category: string; date: string; excerpt: string; body: string[]; league?: string; team?: string };
export type StandingRow = { team: string; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; gd: number; points: number; form: ("W" | "D" | "L")[] };

export const TODAY = "2026-12-27";

export const leagues: League[] = [
  { slug: "premier-league", name: "Premier League", country: "Anh", flag: "🏴", color: "#7c3aed" },
  { slug: "la-liga", name: "La Liga", country: "Tây Ban Nha", flag: "🇪🇸", color: "#f97316" },
  { slug: "serie-a", name: "Serie A", country: "Ý", flag: "🇮🇹", color: "#0ea5e9" },
  { slug: "bundesliga", name: "Bundesliga", country: "Đức", flag: "🇩🇪", color: "#ef4444" },
  { slug: "ligue-1", name: "Ligue 1", country: "Pháp", flag: "🇫🇷", color: "#22c55e" },
];

type TeamSeed = [string, string, string, string, string, number, string, string, [string, string, string][]];
// [slug, name, short, city, stadium, founded, coach, color, players[name, pos, nationality]]
const teamSeeds: Record<string, TeamSeed[]> = {
  "premier-league": [
    ["man-city", "Manchester City", "MCI", "Manchester", "Etihad Stadium", 1880, "Pep Guardiola", "#6cabdd", [["Erling Haaland", "FW", "Na Uy"], ["Phil Foden", "MF", "Anh"], ["Rúben Dias", "DF", "Bồ Đào Nha"]]],
    ["arsenal", "Arsenal", "ARS", "London", "Emirates Stadium", 1886, "Mikel Arteta", "#ef0107", [["Bukayo Saka", "FW", "Anh"], ["Martin Ødegaard", "MF", "Na Uy"], ["William Saliba", "DF", "Pháp"]]],
    ["liverpool", "Liverpool", "LIV", "Liverpool", "Anfield", 1892, "Arne Slot", "#c8102e", [["Mohamed Salah", "FW", "Ai Cập"], ["Alexis Mac Allister", "MF", "Argentina"], ["Virgil van Dijk", "DF", "Hà Lan"]]],
    ["chelsea", "Chelsea", "CHE", "London", "Stamford Bridge", 1905, "Enzo Maresca", "#034694", [["Cole Palmer", "MF", "Anh"], ["Nicolas Jackson", "FW", "Senegal"], ["Levi Colwill", "DF", "Anh"]]],
    ["man-united", "Manchester United", "MUN", "Manchester", "Old Trafford", 1878, "Ruben Amorim", "#da291c", [["Bruno Fernandes", "MF", "Bồ Đào Nha"], ["Rasmus Højlund", "FW", "Đan Mạch"], ["Lisandro Martínez", "DF", "Argentina"]]],
    ["tottenham", "Tottenham Hotspur", "TOT", "London", "Tottenham Hotspur Stadium", 1882, "Thomas Frank", "#132257", [["James Maddison", "MF", "Anh"], ["Dominic Solanke", "FW", "Anh"], ["Cristian Romero", "DF", "Argentina"]]],
  ],
  "la-liga": [
    ["real-madrid", "Real Madrid", "RMA", "Madrid", "Santiago Bernabéu", 1902, "Xabi Alonso", "#febe10", [["Kylian Mbappé", "FW", "Pháp"], ["Jude Bellingham", "MF", "Anh"], ["Antonio Rüdiger", "DF", "Đức"]]],
    ["barcelona", "Barcelona", "BAR", "Barcelona", "Spotify Camp Nou", 1899, "Hansi Flick", "#a50044", [["Lamine Yamal", "FW", "Tây Ban Nha"], ["Pedri", "MF", "Tây Ban Nha"], ["Robert Lewandowski", "FW", "Ba Lan"]]],
    ["atletico-madrid", "Atlético Madrid", "ATM", "Madrid", "Metropolitano", 1903, "Diego Simeone", "#cb3524", [["Antoine Griezmann", "FW", "Pháp"], ["Koke", "MF", "Tây Ban Nha"], ["Jan Oblak", "GK", "Slovenia"]]],
    ["athletic-club", "Athletic Club", "ATH", "Bilbao", "San Mamés", 1898, "Ernesto Valverde", "#ee2523", [["Nico Williams", "FW", "Tây Ban Nha"], ["Oihan Sancet", "MF", "Tây Ban Nha"], ["Unai Simón", "GK", "Tây Ban Nha"]]],
    ["real-sociedad", "Real Sociedad", "RSO", "San Sebastián", "Reale Arena", 1909, "Sergio Francisco", "#0067b1", [["Mikel Oyarzabal", "FW", "Tây Ban Nha"], ["Takefusa Kubo", "FW", "Nhật Bản"], ["Brais Méndez", "MF", "Tây Ban Nha"]]],
    ["sevilla", "Sevilla", "SEV", "Sevilla", "Ramón Sánchez-Pizjuán", 1890, "Matías Almeyda", "#d71920", [["Dodi Lukébakio", "FW", "Bỉ"], ["Isaac Romero", "FW", "Tây Ban Nha"], ["Loïc Badé", "DF", "Pháp"]]],
  ],
  "serie-a": [
    ["inter", "Inter", "INT", "Milano", "San Siro", 1908, "Cristian Chivu", "#0068a8", [["Lautaro Martínez", "FW", "Argentina"], ["Nicolò Barella", "MF", "Ý"], ["Alessandro Bastoni", "DF", "Ý"]]],
    ["ac-milan", "AC Milan", "MIL", "Milano", "San Siro", 1899, "Massimiliano Allegri", "#fb090b", [["Rafael Leão", "FW", "Bồ Đào Nha"], ["Christian Pulisic", "FW", "Mỹ"], ["Mike Maignan", "GK", "Pháp"]]],
    ["juventus", "Juventus", "JUV", "Torino", "Allianz Stadium", 1897, "Igor Tudor", "#111111", [["Dušan Vlahović", "FW", "Serbia"], ["Kenan Yıldız", "FW", "Thổ Nhĩ Kỳ"], ["Gleison Bremer", "DF", "Brazil"]]],
    ["napoli", "Napoli", "NAP", "Napoli", "Diego Armando Maradona", 1926, "Antonio Conte", "#12a0d7", [["Romelu Lukaku", "FW", "Bỉ"], ["Scott McTominay", "MF", "Scotland"], ["Giovanni Di Lorenzo", "DF", "Ý"]]],
    ["roma", "AS Roma", "ROM", "Roma", "Stadio Olimpico", 1927, "Gian Piero Gasperini", "#8e1f2f", [["Paulo Dybala", "FW", "Argentina"], ["Lorenzo Pellegrini", "MF", "Ý"], ["Gianluca Mancini", "DF", "Ý"]]],
    ["atalanta", "Atalanta", "ATA", "Bergamo", "Gewiss Stadium", 1907, "Ivan Jurić", "#1e71b8", [["Ademola Lookman", "FW", "Nigeria"], ["Charles De Ketelaere", "MF", "Bỉ"], ["Éderson", "MF", "Brazil"]]],
  ],
  bundesliga: [
    ["bayern", "Bayern München", "FCB", "München", "Allianz Arena", 1900, "Vincent Kompany", "#dc052d", [["Harry Kane", "FW", "Anh"], ["Jamal Musiala", "MF", "Đức"], ["Joshua Kimmich", "MF", "Đức"]]],
    ["dortmund", "Borussia Dortmund", "BVB", "Dortmund", "Signal Iduna Park", 1909, "Niko Kovač", "#fde100", [["Serhou Guirassy", "FW", "Guinea"], ["Julian Brandt", "MF", "Đức"], ["Nico Schlotterbeck", "DF", "Đức"]]],
    ["leverkusen", "Bayer Leverkusen", "B04", "Leverkusen", "BayArena", 1904, "Kasper Hjulmand", "#e32221", [["Patrik Schick", "FW", "Séc"], ["Alejandro Grimaldo", "DF", "Tây Ban Nha"], ["Exequiel Palacios", "MF", "Argentina"]]],
    ["leipzig", "RB Leipzig", "RBL", "Leipzig", "Red Bull Arena", 2009, "Ole Werner", "#dd0741", [["Loïs Openda", "FW", "Bỉ"], ["Xavi Simons", "MF", "Hà Lan"], ["Willi Orbán", "DF", "Hungary"]]],
    ["stuttgart", "VfB Stuttgart", "VFB", "Stuttgart", "MHPArena", 1893, "Sebastian Hoeneß", "#e32219", [["Deniz Undav", "FW", "Đức"], ["Angelo Stiller", "MF", "Đức"], ["Maximilian Mittelstädt", "DF", "Đức"]]],
    ["frankfurt", "Eintracht Frankfurt", "SGE", "Frankfurt", "Deutsche Bank Park", 1899, "Dino Toppmöller", "#e1000f", [["Hugo Ekitiké", "FW", "Pháp"], ["Mario Götze", "MF", "Đức"], ["Robin Koch", "DF", "Đức"]]],
  ],
  "ligue-1": [
    ["psg", "Paris Saint-Germain", "PSG", "Paris", "Parc des Princes", 1970, "Luis Enrique", "#004170", [["Ousmane Dembélé", "FW", "Pháp"], ["Vitinha", "MF", "Bồ Đào Nha"], ["Achraf Hakimi", "DF", "Ma-rốc"]]],
    ["marseille", "Marseille", "OM", "Marseille", "Vélodrome", 1899, "Roberto De Zerbi", "#2faee0", [["Mason Greenwood", "FW", "Anh"], ["Pierre-Emile Højbjerg", "MF", "Đan Mạch"], ["Leonardo Balerdi", "DF", "Argentina"]]],
    ["monaco", "AS Monaco", "ASM", "Monaco", "Stade Louis II", 1924, "Adi Hütter", "#e51b22", [["Aleksandr Golovin", "MF", "Nga"], ["Maghnes Akliouche", "MF", "Pháp"], ["Thilo Kehrer", "DF", "Đức"]]],
    ["lyon", "Lyon", "OL", "Lyon", "Groupama Stadium", 1950, "Paulo Fonseca", "#da0812", [["Alexandre Lacazette", "FW", "Pháp"], ["Corentin Tolisso", "MF", "Pháp"], ["Nicolás Tagliafico", "DF", "Argentina"]]],
    ["lille", "Lille", "LOSC", "Lille", "Stade Pierre-Mauroy", 1944, "Bruno Génésio", "#e01e13", [["Jonathan David", "FW", "Canada"], ["Benjamin André", "MF", "Pháp"], ["Lucas Chevalier", "GK", "Pháp"]]],
    ["nice", "Nice", "OGCN", "Nice", "Allianz Riviera", 1904, "Franck Haise", "#cc0000", [["Terem Moffi", "FW", "Nigeria"], ["Sofiane Diop", "MF", "Ma-rốc"], ["Dante", "DF", "Brazil"]]],
  ],
};

// PRNG cố định (mulberry32)
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const slugify = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/g, "o").replace(/ı/g, "i").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const teams: Team[] = [];
export const players: Player[] = [];
{
  const r = rng(7);
  for (const lg of leagues) {
    for (const t of teamSeeds[lg.slug]) {
      const [slug, name, short, city, stadium, founded, coach, color, ps] = t;
      teams.push({ slug, name, short, league: lg.slug, city, stadium, founded, coach, color });
      ps.forEach(([pname, pos, nat], i) => {
        players.push({
          slug: slugify(pname), name: pname, team: slug, position: pos as Player["position"],
          number: [9, 10, 4][i] ?? 7 + i, nationality: nat, age: 21 + Math.floor(r() * 13),
          rating: Math.round((7 + r() * 1.6) * 10) / 10, goals: 0, assists: 0, appearances: 0,
        });
      });
    }
  }
}

export const teamBySlug = (s: string) => teams.find((t) => t.slug === s);
export const leagueBySlug = (s: string) => leagues.find((l) => l.slug === s);
export const playerBySlug = (s: string) => players.find((p) => p.slug === s);
export const playersOf = (team: string) => players.filter((p) => p.team === team);
export const teamsOf = (league: string) => teams.filter((t) => t.league === league);

// Ngày theo vòng: vòng 1 = 2026-11-08 ... vòng 8 = 2026-12-27 (hôm nay), vòng 9-10 sắp tới.
function roundDate(round: number) {
  const d = new Date(Date.UTC(2026, 10, 8 + (round - 1) * 7));
  return d.toISOString().slice(0, 10);
}

function makeStats(r: () => number, hs: number, as: number): MatchStats {
  const pos = 35 + Math.floor(r() * 31);
  const sh = 6 + hs * 2 + Math.floor(r() * 8);
  const sa = 5 + as * 2 + Math.floor(r() * 8);
  const yh = Math.floor(r() * 4), ya = Math.floor(r() * 4);
  return {
    possession: [pos, 100 - pos], shots: [sh, sa],
    shotsOnTarget: [Math.max(hs, Math.floor(sh * (0.3 + r() * 0.2))), Math.max(as, Math.floor(sa * (0.3 + r() * 0.2)))],
    corners: [Math.floor(r() * 10), Math.floor(r() * 9)], fouls: [6 + Math.floor(r() * 10), 6 + Math.floor(r() * 10)],
    yellow: [yh, ya], red: [r() < 0.06 ? 1 : 0, r() < 0.06 ? 1 : 0],
  };
}

export const matches: Match[] = [];
{
  const kickoffs = ["19:30", "22:00", "00:30"];
  let mid = 1000;
  leagues.forEach((lg, li) => {
    const ts = teamsOf(lg.slug).map((t) => t.slug);
    // Lịch vòng tròn 6 đội (circle method), 2 lượt = 10 vòng
    const rounds: [string, string][][] = [];
    const arr = [...ts];
    for (let rd = 0; rd < 5; rd++) {
      const pairs: [string, string][] = [];
      for (let i = 0; i < 3; i++) pairs.push(rd % 2 === 0 ? [arr[i], arr[5 - i]] : [arr[5 - i], arr[i]]);
      rounds.push(pairs);
      arr.splice(1, 0, arr.pop() as string);
    }
    rounds.push(...rounds.map((p) => p.map(([h, a]) => [a, h] as [string, string])));
    rounds.forEach((pairs, ri) => {
      const round = ri + 1;
      pairs.forEach(([home, away], pi) => {
        const r = rng(li * 1000 + round * 10 + pi + 1);
        const id = String(mid++);
        const date = roundDate(round);
        const kickoff = kickoffs[pi];
        let status: Match["status"] = round < 8 ? "finished" : round > 8 ? "scheduled" : (["finished", "live", "scheduled"] as const)[pi];
        if (round === 8 && li === 4 && pi === 2) status = "live";
        const minute = status === "live" ? 20 + Math.floor(r() * 65) : null;
        let hs: number | null = null, as: number | null = null;
        const events: MatchEvent[] = [];
        let stats: MatchStats | null = null;
        if (status !== "scheduled") {
          const fullH = Math.floor(r() * 3.6), fullA = Math.floor(r() * 2.9);
          const limit = minute ?? 90;
          const hp = playersOf(home), ap = playersOf(away);
          for (let g = 0; g < fullH; g++) { const m = 1 + Math.floor(r() * 90); if (m <= limit) events.push({ minute: m, team: "home", type: "goal", player: hp[Math.floor(r() * 3) % 3 === 2 && r() < 0.6 ? 0 : Math.floor(r() * 2)].name }); }
          for (let g = 0; g < fullA; g++) { const m = 1 + Math.floor(r() * 90); if (m <= limit) events.push({ minute: m, team: "away", type: "goal", player: ap[Math.floor(r() * 2)].name }); }
          hs = events.filter((e) => e.team === "home").length;
          as = events.filter((e) => e.team === "away").length;
          stats = makeStats(r, hs, as);
          for (let y = 0; y < stats.yellow[0]; y++) { const m = 5 + Math.floor(r() * 85); if (m <= limit) events.push({ minute: m, team: "home", type: "yellow", player: hp[2].name }); }
          for (let y = 0; y < stats.yellow[1]; y++) { const m = 5 + Math.floor(r() * 85); if (m <= limit) events.push({ minute: m, team: "away", type: "yellow", player: ap[2].name }); }
          events.sort((a, b) => a.minute - b.minute);
        }
        matches.push({ id, league: lg.slug, round, date, kickoff, home, away, status, minute, homeScore: hs, awayScore: as, events, stats, venue: teamBySlug(home)!.stadium });
      });
    });
  });
  // Thống kê cầu thủ từ các trận đã đá
  const r = rng(99);
  for (const m of matches) {
    if (m.status === "scheduled") continue;
    for (const p of [...playersOf(m.home), ...playersOf(m.away)]) p.appearances++;
    for (const e of m.events) {
      if (e.type !== "goal") continue;
      const p = players.find((x) => x.name === e.player);
      if (p) p.goals++;
      const mates = playersOf(e.team === "home" ? m.home : m.away).filter((x) => x.name !== e.player);
      if (r() < 0.75 && mates.length) mates[Math.floor(r() * mates.length)].assists++;
    }
  }
}

export const matchById = (id: string) => matches.find((m) => m.id === id);
export const liveMatches = () => matches.filter((m) => m.status === "live");
export const fixtures = () => matches.filter((m) => m.status === "scheduled").sort((a, b) => (a.date + a.kickoff).localeCompare(b.date + b.kickoff));
export const results = () => matches.filter((m) => m.status === "finished").sort((a, b) => b.date.localeCompare(a.date) || a.kickoff.localeCompare(b.kickoff));
export const matchesOfTeam = (team: string) => matches.filter((m) => m.home === team || m.away === team);

export function standings(league: string): StandingRow[] {
  const rows = new Map<string, StandingRow>();
  for (const t of teamsOf(league)) rows.set(t.slug, { team: t.slug, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0, form: [] });
  const done = matches.filter((m) => m.league === league && m.status === "finished").sort((a, b) => a.round - b.round);
  for (const m of done) {
    const h = rows.get(m.home)!, a = rows.get(m.away)!;
    const hs = m.homeScore!, as = m.awayScore!;
    h.played++; a.played++; h.gf += hs; h.ga += as; a.gf += as; a.ga += hs;
    if (hs > as) { h.won++; a.lost++; h.points += 3; h.form.push("W"); a.form.push("L"); }
    else if (hs < as) { a.won++; h.lost++; a.points += 3; h.form.push("L"); a.form.push("W"); }
    else { h.drawn++; a.drawn++; h.points++; a.points++; h.form.push("D"); a.form.push("D"); }
  }
  return [...rows.values()]
    .map((x) => ({ ...x, gd: x.gf - x.ga, form: x.form.slice(-5) }))
    .sort((x, y) => y.points - x.points || y.gd - x.gd || y.gf - x.gf);
}

export type Prediction = { match: Match; home: number; draw: number; away: number; pick: string; score: string; note: string };
export function predictions(): Prediction[] {
  return fixtures().slice(0, 12).map((m) => {
    const table = standings(m.league);
    const hr = table.find((x) => x.team === m.home)!, ar = table.find((x) => x.team === m.away)!;
    const diff = (hr.points - ar.points) / Math.max(1, hr.played) + 0.35; // lợi thế sân nhà
    const home = Math.round(Math.min(75, Math.max(15, 42 + diff * 14)));
    const away = Math.round(Math.min(70, Math.max(12, 30 - diff * 12)));
    const draw = 100 - home - away;
    const H = teamBySlug(m.home)!, A = teamBySlug(m.away)!;
    const pick = home >= away + 10 ? `${H.name} thắng` : away >= home + 10 ? `${A.name} thắng` : "Hòa hoặc cách biệt 1 bàn";
    const hg = Math.max(0, Math.round(hr.gf / Math.max(1, hr.played))), ag = Math.max(0, Math.round(ar.gf / Math.max(1, ar.played)) - (home > away ? 1 : 0));
    return {
      match: m, home, draw, away, pick, score: `${hg}-${Math.max(0, ag)}`,
      note: `${H.name} đứng thứ ${table.indexOf(hr) + 1} (${hr.points} điểm, phong độ ${hr.form.join("") || "—"}), ${A.name} đứng thứ ${table.indexOf(ar) + 1} (${ar.points} điểm, phong độ ${ar.form.join("") || "—"}).`,
    };
  });
}

export const news: News[] = [
  { slug: "haaland-lap-cu-dup", title: "Haaland lập cú đúp, Man City thu hẹp khoảng cách với ngôi đầu", category: "Premier League", date: "2026-12-27", league: "premier-league", team: "man-city", excerpt: "Tiền đạo người Na Uy tiếp tục cho thấy phong độ hủy diệt trong giai đoạn Boxing Day.", body: ["Erling Haaland một lần nữa là người hùng của Manchester City với hai bàn thắng trong hiệp hai.", "Pep Guardiola cho biết đội bóng đang dần lấy lại sự ổn định sau giai đoạn đầu mùa khó khăn.", "Man City sẽ bước vào loạt trận đầu năm 2027 với nhiều tự tin."] },
  { slug: "yamal-ky-luc", title: "Lamine Yamal tiếp tục phá kỷ lục ở tuổi 19", category: "La Liga", date: "2026-12-26", league: "la-liga", team: "barcelona", excerpt: "Cầu thủ chạy cánh của Barcelona trở thành tâm điểm của bóng đá Tây Ban Nha.", body: ["Yamal có thêm một pha kiến tạo và một bàn thắng trong trận gần nhất.", "Hansi Flick ca ngợi sự trưởng thành của học trò cả trong và ngoài sân cỏ."] },
  { slug: "mbappe-real-madrid", title: "Mbappé dẫn đầu danh sách ghi bàn của Real Madrid", category: "La Liga", date: "2026-12-25", league: "la-liga", team: "real-madrid", excerpt: "Xabi Alonso hài lòng với sự kết hợp giữa Mbappé và Bellingham.", body: ["Real Madrid đang có chuỗi trận bất bại ấn tượng.", "Mbappé tiếp tục là mũi nhọn số một trên hàng công."] },
  { slug: "inter-ngoi-dau", title: "Inter giữ vững ngôi đầu Serie A trước kỳ nghỉ đông", category: "Serie A", date: "2026-12-24", league: "serie-a", team: "inter", excerpt: "Lautaro Martínez tỏa sáng giúp Inter có ba điểm quan trọng.", body: ["Inter thể hiện sự chắc chắn ở cả hai đầu sân.", "Cuộc đua vô địch Serie A được dự báo sẽ rất căng thẳng ở lượt về."] },
  { slug: "kane-bayern", title: "Harry Kane cán mốc mới cùng Bayern München", category: "Bundesliga", date: "2026-12-23", league: "bundesliga", team: "bayern", excerpt: "Tiền đạo người Anh tiếp tục ghi bàn đều đặn ở Bundesliga.", body: ["Kane đã ghi bàn trong phần lớn các trận đấu mùa này.", "Vincent Kompany đánh giá cao tinh thần chuyên nghiệp của đội trưởng tuyển Anh."] },
  { slug: "psg-dembele", title: "Dembélé và PSG bứt tốc tại Ligue 1", category: "Ligue 1", date: "2026-12-22", league: "ligue-1", team: "psg", excerpt: "Luis Enrique xây dựng một PSG giàu tốc độ và tính tập thể.", body: ["PSG thắng thuyết phục và nới rộng khoảng cách.", "Dembélé tiếp tục là cầu thủ quan trọng nhất trên hàng công."] },
  { slug: "chuyen-nhuong-thang-1", title: "Thị trường chuyển nhượng tháng 1: những cái tên đáng chú ý", category: "Chuyển nhượng", date: "2026-12-21", excerpt: "Các CLB lớn đang chuẩn bị cho kỳ chuyển nhượng mùa đông.", body: ["Nhiều đội bóng cần bổ sung lực lượng ở hàng phòng ngự.", "Những thương vụ cho mượn được dự báo sẽ chiếm phần lớn."] },
  { slug: "phan-tich-chien-thuat-arsenal", title: "Phân tích: Vì sao Arsenal phòng ngự tốt nhất Premier League", category: "Phân tích", date: "2026-12-20", league: "premier-league", team: "arsenal", excerpt: "Cặp trung vệ Saliba – Gabriel cùng hệ thống pressing của Arteta.", body: ["Arsenal để thủng lưới ít nhất giải đấu nhờ sự tổ chức chặt chẽ.", "Khả năng tranh chấp bóng bổng và pressing tầm cao là điểm mạnh nổi bật."] },
];
export const newsBySlug = (s: string) => news.find((n) => n.slug === s);

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
