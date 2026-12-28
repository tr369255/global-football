export type SymbolId = 'thantai' | 'chest' | 'seven' | 'ingot' | 'cat' | 'envelope' | 'firecracker'

export interface SymbolDef {
  id: SymbolId
  label: string
  img: string
  weight: number
  /** pay multipliers of the LINE bet for 3, 4, 5 in a row */
  pays: [number, number, number]
}

export const SYMBOLS: SymbolDef[] = [
  { id: 'thantai', label: 'THẦN TÀI', img: '/slots/thantai.webp', weight: 3, pays: [25, 100, 500] }, // wild
  { id: 'chest', label: 'NỔ HŨ', img: '/slots/chest.webp', weight: 2, pays: [0, 0, 0] }, // scatter / jackpot
  { id: 'seven', label: '777', img: '/slots/seven.webp', weight: 5, pays: [15, 60, 250] },
  { id: 'ingot', label: 'THỎI VÀNG', img: '/slots/ingot.webp', weight: 8, pays: [10, 40, 150] },
  { id: 'cat', label: 'MÈO VÀNG', img: '/slots/cat.webp', weight: 11, pays: [6, 25, 90] },
  { id: 'envelope', label: 'LÌ XÌ', img: '/slots/envelope.webp', weight: 14, pays: [4, 15, 60] },
  { id: 'firecracker', label: 'PHÁO HOA', img: '/slots/firecracker.webp', weight: 17, pays: [2, 8, 30] },
]

export const SYM: Record<SymbolId, SymbolDef> = Object.fromEntries(SYMBOLS.map((s) => [s.id, s])) as Record<SymbolId, SymbolDef>

export const WILD: SymbolId = 'thantai'
export const SCATTER: SymbolId = 'chest'
/** scatter pays, multiplier of TOTAL bet, for 3 / 4 chests anywhere; 5 chests = jackpot */
export const SCATTER_PAYS: Record<number, number> = { 3: 5, 4: 25 }

export const ROWS = 3
export const REELS = 5

/** 20 classic paylines, each entry = row index per reel */
export const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0],
  [2, 1, 1, 1, 2], [1, 0, 1, 2, 1], [1, 2, 1, 0, 1], [0, 1, 0, 1, 0], [2, 1, 2, 1, 2],
  [1, 1, 0, 1, 1], [1, 1, 2, 1, 1], [0, 2, 0, 2, 0], [2, 0, 2, 0, 2], [0, 2, 2, 2, 0],
]

export const BET_LEVELS = [1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000]
export const START_BALANCE = 20_000_000
export const JACKPOT_SEED = 88_888_888

const TOTAL_WEIGHT = SYMBOLS.reduce((s, x) => s + x.weight, 0)

export function randomSymbol(rng: () => number = Math.random): SymbolId {
  let r = rng() * TOTAL_WEIGHT
  for (const s of SYMBOLS) {
    r -= s.weight
    if (r < 0) return s.id
  }
  return SYMBOLS[SYMBOLS.length - 1].id
}

/** grid[reel][row] */
export type Grid = SymbolId[][]

export function spinGrid(rng: () => number = Math.random): Grid {
  return Array.from({ length: REELS }, () => Array.from({ length: ROWS }, () => randomSymbol(rng)))
}

export interface LineWin {
  line: number
  symbol: SymbolId
  count: number
  amount: number
}

export interface SpinResult {
  lines: LineWin[]
  scatterCount: number
  scatterWin: number
  jackpot: boolean
  total: number
  cells: Set<string>
}

export function evaluate(grid: Grid, totalBet: number): SpinResult {
  const lineBet = totalBet / PAYLINES.length
  const lines: LineWin[] = []
  const cells = new Set<string>()

  PAYLINES.forEach((rows, li) => {
    const syms = rows.map((row, reel) => grid[reel][row])
    if (syms[0] === SCATTER) return
    // the paying symbol is the first non-wild from the left (all wilds => wild pays)
    const base = syms.find((s) => s !== WILD) ?? WILD
    if (base === SCATTER) {
      // wilds followed by scatter: count leading wilds as wild line
      let n = 0
      while (n < 5 && syms[n] === WILD) n++
      if (n >= 3) {
        const amount = Math.round(SYM[WILD].pays[n - 3] * lineBet)
        lines.push({ line: li, symbol: WILD, count: n, amount })
        for (let r = 0; r < n; r++) cells.add(`${r}-${rows[r]}`)
      }
      return
    }
    let count = 0
    while (count < 5 && (syms[count] === base || syms[count] === WILD)) count++
    if (count >= 3) {
      const amount = Math.round(SYM[base].pays[count - 3] * lineBet)
      if (amount > 0) {
        lines.push({ line: li, symbol: base, count, amount })
        for (let r = 0; r < count; r++) cells.add(`${r}-${rows[r]}`)
      }
    }
  })

  let scatterCount = 0
  grid.forEach((col, reel) =>
    col.forEach((s, row) => {
      if (s === SCATTER) scatterCount++
    }),
  )
  const jackpot = scatterCount >= 5
  const scatterWin = jackpot ? 0 : Math.round((SCATTER_PAYS[scatterCount] ?? 0) * totalBet)
  if (scatterCount >= 3) {
    grid.forEach((col, reel) =>
      col.forEach((s, row) => {
        if (s === SCATTER) cells.add(`${reel}-${row}`)
      }),
    )
  }
  const total = lines.reduce((s, l) => s + l.amount, 0) + scatterWin
  return { lines, scatterCount, scatterWin, jackpot, total, cells }
}

export function formatPoints(n: number): string {
  return Math.round(n).toLocaleString('vi-VN')
}
