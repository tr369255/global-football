import { leagueKeyFromName, type LeagueInfo, type Market, type PMatch } from "@/lib/predict-data";

// Kiểm tra dữ liệu trận do Admin gửi lên trước khi lưu vào cơ sở dữ liệu.
const num = (v: unknown, min: number, max: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
const odd = (v: unknown, d = 1.9) => Math.round(num(v, 1.01, 1000, d) * 100) / 100;
const int = (v: unknown, min: number, max: number, d = 0) => Math.round(num(v, min, max, d));
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const pair = (v: unknown, max: number): [number, number] => (Array.isArray(v) ? [int(v[0], 0, max), int(v[1], 0, max)] : [0, 0]);

export function sanitizeMatch(raw: unknown): PMatch | null {
  const x = (raw ?? {}) as Record<string, unknown>;
  const id = str(x.id, 40);
  const home = str(x.home, 60);
  const away = str(x.away, 60);
  const league = str(x.league, 80);
  const leagueKey = str(x.leagueKey, 50) || leagueKeyFromName(league);
  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id) || !home || !away || !league || !leagueKey) return null;
  const status = x.status === "live" || x.status === "finished" ? x.status : "upcoming";
  const o = (x.odds ?? {}) as Record<string, unknown>;
  const h = (x.hdp ?? {}) as Record<string, unknown>;
  const u = (x.ou ?? {}) as Record<string, unknown>;
  const short = (s: unknown, name: string) => str(s, 6) || name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 3).toUpperCase();
  const kickoff = str(x.kickoff, 5);
  const color = (c: unknown) => (typeof c === "string" && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : undefined);
  return {
    id, home, away, league, leagueKey, status,
    homeShort: short(x.homeShort, home), awayShort: short(x.awayShort, away),
    homeLogo: short(x.homeLogo ?? x.homeShort, home), awayLogo: short(x.awayLogo ?? x.awayShort, away),
    homeColor: color(x.homeColor), awayColor: color(x.awayColor),
    kind: x.kind === "virtual" ? "virtual" : "normal",
    minute: status === "live" ? int(x.minute, 0, x.kind === "virtual" ? 30 : 130, 1) : undefined,
    kickoff: /^\d{2}:\d{2}$/.test(kickoff) ? kickoff : undefined,
    day: status === "upcoming" ? int(x.day, 0, 366, 0) : undefined,
    date: status === "upcoming" && typeof x.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && !Number.isNaN(Date.parse(x.date)) ? x.date : undefined,
    score: pair(x.score, 99), corners: pair(x.corners, 99), yellow: pair(x.yellow, 30),
    odds: { home: odd(o.home), draw: odd(o.draw, 3.2), away: odd(o.away) },
    hdp: { line: Math.round(num(h.line, -10, 10, 0) * 4) / 4, home: odd(h.home), away: odd(h.away) },
    ou: { line: Math.round(num(u.line, 0, 20, 2.5) * 4) / 4, over: odd(u.over), under: odd(u.under) },
    extra: int(x.extra, 0, 200, 24),
    locked: str(x.locked, 60) || undefined,
    mainLocks: sanitizeLocks(x.mainLocks),
    markets: x.markets === undefined || x.markets === null ? undefined : sanitizeMarkets(x.markets),
  };
}

function sanitizeLocks(v: unknown): PMatch["mainLocks"] {
  const l = (v ?? {}) as Record<string, unknown>;
  const out = { x12: l.x12 === true, hdp: l.hdp === true, ou: l.ou === true };
  return out.x12 || out.hdp || out.ou ? out : undefined;
}

const idOk = (v: unknown, d: string) => (typeof v === "string" && /^[a-zA-Z0-9_-]{1,40}$/.test(v) ? v : d);
export function sanitizeMarkets(v: unknown): Market[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 30).flatMap((g, gi) => {
    const x = (g ?? {}) as Record<string, unknown>;
    const name = str(x.name, 60);
    if (!name) return [];
    const picks = (Array.isArray(x.picks) ? x.picks : []).slice(0, 40).flatMap((p, pi) => {
      const y = (p ?? {}) as Record<string, unknown>;
      const label = str(y.label, 40);
      return label ? [{ id: idOk(y.id, `p${gi}-${pi}`), label, odd: odd(y.odd), locked: y.locked === true || undefined }] : [];
    });
    return [{ id: idOk(x.id, `g${gi}`), name, locked: x.locked === true || undefined, picks }];
  });
}

export function sanitizeLeague(raw: unknown): LeagueInfo | null {
  const x = (raw ?? {}) as Record<string, unknown>;
  const label = str(x.label ?? x.name, 80);
  const key = str(x.key, 50) || leagueKeyFromName(label);
  if (!label || !/^[a-z0-9-]{1,50}$/.test(key)) return null;
  const flag = str(x.flag, 16);
  return { key, label, name: label.toUpperCase(), group: str(x.group, 40) || "Khác", flag: flag || undefined, hidden: x.hidden === true || undefined };
}
