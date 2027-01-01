// Lucky Cat Slot - pure math engine (5 reels x 3 rows, 243 ways)
export const REEL_COUNT = 5;
export const ROW_COUNT = 3;
export const WAY_COUNT = 243;
export type SymbolId = "J"|"Q"|"K"|"A"|"banana"|"bag"|"mango"|"durian"|"peach"|"jar"|"bowl"|"wild"|"chest";
export type PaySymbol = Exclude<SymbolId, "chest">;
export type Grid = SymbolId[][];

export const ALL_SYMBOLS: SymbolId[] = ["J","Q","K","A","banana","bag","mango","durian","peach","jar","bowl","wild","chest"];
export const PAY_SYMBOLS: PaySymbol[] = ["J","Q","K","A","banana","bag","mango","durian","peach","jar","bowl","wild"];
export const PAYTABLE: Record<PaySymbol,[number,number,number]> = {
  J:[0.1,0.3,1.2], Q:[0.12,0.35,1.5], K:[0.15,0.48,1.9], A:[0.2,0.6,2.5],
  banana:[0.3,0.95,3.8], bag:[0.4,1.35,5.3], mango:[0.55,1.7,6.6], durian:[0.7,2.3,8.5],
  peach:[1.5,4.75,19], jar:[2.85,9.5,38], bowl:[3.8,11.4,47.5], wild:[1.5,4.75,22.8],
};

export const SCATTER_PAY: Record<number, number> = { 3: 4, 4: 20, 5: 100 };
export const FEATURE_TRIGGER_SCATTERS = 3;
export const FREE_SPINS_AWARD: Record<number, number> = { 3: 10, 4: 12, 5: 15 };
export const RETRIGGER_SCATTERS = 3;
export const RETRIGGER_SPINS = 5;
export const FREE_SPINS_FOR_BUY = 10;
export const BUY_FEATURE_COST = 25;
export const MAX_FREE_MULTIPLIER = 10;

export const SYMBOL_WEIGHTS: Record<SymbolId, number> = {
  J: 15, Q: 14, K: 12, A: 10, banana: 9, bag: 7, mango: 6, durian: 5,
  peach: 2.4, jar: 1.2, bowl: 0.8, wild: 3.2, chest: 2.6,
};
export const FILLER_WEIGHTS: Record<SymbolId, number> = {
  J: 15, Q: 14, K: 12, A: 10, banana: 9, bag: 7, mango: 6, durian: 5,
  peach: 2.4, jar: 1.2, bowl: 0.8, wild: 0, chest: 0,
};
export type RandomFn = () => number;

export function createSeededRandom(seed: number): RandomFn {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function pickWeighted(rng: RandomFn, w: Record<SymbolId, number>): SymbolId {
  let total = 0;
  for (const s of ALL_SYMBOLS) total += w[s];
  let roll = rng() * total;
  for (const s of ALL_SYMBOLS) { roll -= w[s]; if (roll < 0) return s; }
  return "J";
}

export function generateGrid(rng: RandomFn): Grid {
  const grid: Grid = [];
  for (let reel = 0; reel < REEL_COUNT; reel += 1) {
    const col: SymbolId[] = [];
    for (let row = 0; row < ROW_COUNT; row += 1) col.push(pickWeighted(rng, SYMBOL_WEIGHTS));
    grid.push(col);
  }
  return grid;
}
export function pickFillerSymbol(rng: RandomFn): SymbolId {
  return pickWeighted(rng, FILLER_WEIGHTS);
}
export function cellKey(reel: number, row: number): string { return `${reel}-${row}`; }

export interface WayWin { symbol: PaySymbol; count: number; ways: number; amount: number; cells: string[]; }
export interface SpinResult {
  grid: Grid; ways: WayWin[]; baseWin: number; scatterCount: number;
  scatterWin: number; multiplier: number; totalWin: number; spinsAwarded: number;
}
export function evaluateGrid(grid: Grid, bet: number, freeMultiplier = 1): SpinResult {
  const mult = Math.max(1, freeMultiplier);
  const ways: WayWin[] = [];
  for (const symbol of PAY_SYMBOLS) {
    let waysSoFar = 1, count = 0;
    const cells: string[] = [];

    for (let reel = 0; reel < REEL_COUNT; reel += 1) {
      const rows: number[] = [];
      for (let row = 0; row < ROW_COUNT; row += 1) {
        const c = grid[reel][row];
        if (symbol === "wild" ? c === "wild" : c === symbol || c === "wild") rows.push(row);
      }
      if (!rows.length) break;
      waysSoFar *= rows.length; count += 1;
      for (const r of rows) cells.push(cellKey(reel, r));
    }
    if (count >= 3) {
      const amount = PAYTABLE[symbol][count - 3] * waysSoFar * bet * mult;
      ways.push({ symbol, count, ways: waysSoFar, amount, cells });
    }
  }

  let scatterCount = 0;
  for (const col of grid) for (const c of col) if (c === "chest") scatterCount += 1;
  const sp = scatterCount >= 3 ? (SCATTER_PAY[scatterCount] ?? SCATTER_PAY[5]) : 0;
  const scatterWin = sp * bet * mult;
  const baseWin = ways.reduce((s, w) => s + w.amount, 0);
  const totalWin = baseWin + scatterWin;
  return {
    grid, ways, baseWin, scatterCount, scatterWin, multiplier: mult, totalWin,
    spinsAwarded: scatterCount >= 3 ? (FREE_SPINS_AWARD[scatterCount] ?? FREE_SPINS_AWARD[5]) : 0,
  };
}

export function buildWinMask(ways: WayWin[]): Set<string> {
  const mask = new Set<string>();
  for (const w of ways) for (const k of w.cells) mask.add(k);
  return mask;
}
export function featureCost(bet: number): number { return bet * BUY_FEATURE_COST; }
