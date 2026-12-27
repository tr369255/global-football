// Tính toán cược xiên (điểm ảo).
export type Leg = { odd: number };

export function combinations<T>(arr: T[], k: number): T[][] {
  const out: T[][] = [];
  const rec = (start: number, cur: T[]) => {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (let i = start; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
}

export const product = (legs: Leg[]) => legs.reduce((p, l) => p * l.odd, 1);
const nCk = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };

export type SystemType = { id: string; label: string; sizes: number[]; desc: string };

/** Các loại xiên hệ thống phù hợp với n trận. */
export function systemTypes(n: number): (SystemType & { count: number })[] {
  const list: SystemType[] = [];
  for (let k = 2; k <= Math.min(n - 1, 6); k++) list.push({ id: `x${k}`, label: `Xiên ${k}`, sizes: [k], desc: `Mọi tổ hợp ${k} trận` });
  if (n === 3) list.push({ id: "trixie", label: "Trixie", sizes: [2, 3], desc: "3 xiên 2 + 1 xiên 3" });
  if (n === 4) {
    list.push({ id: "yankee", label: "Yankee", sizes: [2, 3, 4], desc: "6 xiên 2 + 4 xiên 3 + 1 xiên 4" });
    list.push({ id: "lucky15", label: "Lucky 15", sizes: [1, 2, 3, 4], desc: "4 đơn + 6 xiên 2 + 4 xiên 3 + 1 xiên 4" });
  }
  return list.map((t) => ({ ...t, count: t.sizes.reduce((s, k) => s + nCk(n, k), 0) }));
}

/** Tất cả vé (tổ hợp) của một loại xiên hệ thống. */
export function systemBets<T extends Leg>(legs: T[], sizes: number[]): T[][] {
  return sizes.flatMap((k) => combinations(legs, k));
}

export const PARLAY_GUIDE = [
  { t: "Cược đơn", d: "Mỗi kèo là một vé riêng. Thắng kèo nào nhận điểm kèo đó." },
  { t: "Xiên thẳng", d: "Gộp tất cả kèo thành 1 vé, tỷ lệ nhân dồn. Phải thắng TẤT CẢ mới nhận thưởng." },
  { t: "Xiên 2 / Xiên 3", d: "Chia thành mọi tổ hợp 2 (hoặc 3) trận. Ví dụ 4 trận → 6 vé xiên 2. Chỉ cần một tổ hợp thắng là có thưởng." },
  { t: "Trixie (3 trận = 4 vé)", d: "3 vé xiên 2 + 1 vé xiên 3. Cần ít nhất 2 trận thắng." },
  { t: "Yankee (4 trận = 11 vé)", d: "6 xiên 2 + 4 xiên 3 + 1 xiên 4. Cần ít nhất 2 trận thắng." },
  { t: "Lucky 15 (4 trận = 15 vé)", d: "Yankee + 4 vé đơn. Chỉ cần 1 trận thắng là có thưởng." },
];
