// Đối chiếu kết quả kèo (điểm ảo). Hàm thuần, dùng chung cho server.
export type LegResult = "win" | "half_win" | "void" | "half_lose" | "lose";
export type FinalResult = { score: [number, number]; corners: [number, number]; yellow: [number, number]; ht?: [number, number] | null };
export type BetLeg = { matchId: string; match: string; market: string; pick: string; odd: number };

/** Hệ số nhân của một chân theo kết quả. */
export function legFactor(r: LegResult, odd: number): number {
  switch (r) {
    case "win": return odd;
    case "half_win": return (1 + odd) / 2;
    case "void": return 1;
    case "half_lose": return 0.5;
    default: return 0;
  }
}

/** Kèo Châu Á: v = chênh lệch đã cộng mốc chấp. Hỗ trợ mốc 1/4 (ăn/thua nửa). */
function asian(value: number, line: number): LegResult {
  const one = (x: number): number => (x > 1e-9 ? 1 : x < -1e-9 ? -1 : 0);
  const quarter = Math.abs(Math.round(line * 4)) % 2 === 1;
  if (!quarter) {
    const r = one(value + line);
    return r > 0 ? "win" : r < 0 ? "lose" : "void";
  }
  const a = one(value + line - 0.25), b = one(value + line + 0.25);
  const s = a + b;
  if (s === 2) return "win";
  if (s === 1) return "half_win";
  if (s === -1) return "half_lose";
  if (s === -2) return "lose";
  return "void";
}

const yes = (b: boolean): LegResult => (b ? "win" : "lose");

function overUnder(pick: string, total: number): LegResult {
  const m = pick.trim().match(/^(Tài|Xỉu)\s+(-?[\d.]+)/i);
  if (!m) return "void";
  const line = Number(m[2]);
  const over = m[1].toLowerCase() === "tài";
  // Tài: total - line > 0 ; Xỉu: line - total > 0  → dùng asian với value = ±total, line = ∓line
  return over ? asian(total, -line) : asian(-total, line);
}

/** Kết quả 1 chân cược theo kết quả trận. Không nhận dạng được → hoàn (void). */
export function settleLeg(leg: BetLeg, f: FinalResult): LegResult {
  const [hs, as] = f.score;
  const market = leg.market.trim();
  const pick = leg.pick.trim();
  const [homeName = "", awayName = ""] = leg.match.split(" vs ").map((x) => x.trim());
  const side = (name: string): "home" | "away" | null => {
    const n = name.replace(/\s+thắng$/i, "").trim().toLowerCase();
    if (n === homeName.toLowerCase() || n === "1") return "home";
    if (n === awayName.toLowerCase() || n === "2") return "away";
    return null;
  };
  const low = market.toLowerCase();

  if (low.startsWith("hiệp 1") && low.includes("1x2")) {
    if (!f.ht) return "void";
    const [h, a] = f.ht;
    if (pick === "X" || pick.toLowerCase() === "hòa") return yes(h === a);
    const s = side(pick);
    return s === "home" ? yes(h > a) : s === "away" ? yes(a > h) : "void";
  }
  if (low.startsWith("phạt góc")) return overUnder(pick, f.corners[0] + f.corners[1]);
  if (low.startsWith("thẻ phạt")) return overUnder(pick, f.yellow[0] + f.yellow[1]);
  if (low.startsWith("bàn thắng đội nhà")) return overUnder(pick, hs);
  if (low.startsWith("bàn thắng đội khách")) return overUnder(pick, as);
  if (low.includes("tài/xỉu")) return overUnder(pick, hs + as);
  if (low.startsWith("tỷ số chính xác")) {
    const m = pick.match(/^(\d+)\s*-\s*(\d+)$/);
    return m ? yes(Number(m[1]) === hs && Number(m[2]) === as) : "void";
  }
  if (low.startsWith("hai đội ghi bàn")) return pick.toLowerCase() === "có" ? yes(hs > 0 && as > 0) : yes(!(hs > 0 && as > 0));
  if (low.startsWith("chẵn/lẻ")) return pick.toLowerCase() === "chẵn" ? yes((hs + as) % 2 === 0) : yes((hs + as) % 2 === 1);
  if (low.startsWith("cơ hội kép")) {
    const p = pick.toUpperCase();
    if (p === "1X") return yes(hs >= as);
    if (p === "12") return yes(hs !== as);
    if (p === "X2") return yes(as >= hs);
    return "void";
  }
  if (low.startsWith("hòa hoàn tiền")) {
    if (hs === as) return "void";
    const s = side(pick);
    return s === "home" ? yes(hs > as) : s === "away" ? yes(as > hs) : "void";
  }
  if (low.includes("châu á") || low.includes("chấp") || low.includes("hdp")) {
    const m = pick.match(/^(.*\S)\s+([+-]?\d+(?:\.\d+)?)$/);
    if (!m) return "void";
    const s = side(m[1]);
    const line = Number(m[2]);
    if (s === "home") return asian(hs - as, line);
    if (s === "away") return asian(as - hs, line);
    return "void";
  }
  if (low.includes("1x2")) {
    if (pick === "X" || pick.toLowerCase() === "hòa") return yes(hs === as);
    const s = side(pick);
    return s === "home" ? yes(hs > as) : s === "away" ? yes(as > hs) : "void";
  }
  return "void";
}

/** Tổng hợp vé: trả về null nếu còn chân chưa có kết quả (trừ khi đã có chân thua). */
export function settleTicket(legs: BetLeg[], results: Record<string, LegResult>, stake: number): { status: "paid" | "lost" | "refund"; payout: number } | null {
  if (legs.some((l) => results[l.matchId] === "lose")) return { status: "lost", payout: 0 };
  if (legs.some((l) => !results[l.matchId])) return null;
  const factor = legs.reduce((p, l) => p * legFactor(results[l.matchId], l.odd), 1);
  if (legs.every((l) => results[l.matchId] === "void")) return { status: "refund", payout: stake };
  return { status: "paid", payout: Math.round(stake * factor) };
}
