export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const
export type Rank = (typeof RANKS)[number]

export const SUITS = ['spades', 'hearts', 'clubs', 'diamonds'] as const
export type Suit = (typeof SUITS)[number]

export const SUIT_SYMBOL: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  clubs: '♣',
  diamonds: '♦',
}

export const SUIT_NAME: Record<Suit, string> = {
  spades: 'bích',
  hearts: 'cơ',
  clubs: 'tép',
  diamonds: 'rô',
}

export interface Card {
  rank: Rank
  suit: Suit
}

export type Side = 'player' | 'banker'
export type Winner = Side | 'tie'

export const BET_SECONDS = 20
export const INITIAL_BALANCE = 20_000_000

export interface TableConfig {
  id: string
  index: number
  city: string
  roomCode: string
  roomId: string
  maxBet: number
  initialBalance: number
  seed: number
  viewers: number
}

/** Bốn bàn chạy song song; mỗi bàn có số dư, bộ bài, phiếu cược nhanh và lịch sử cầu riêng. */
export const TABLES: TableConfig[] = [
  { id: 'sg', index: 1, city: 'Sài Gòn', roomCode: 'S03', roomId: '1798409762582550', maxBet: 2_500_000, initialBalance: INITIAL_BALANCE, seed: 20261228, viewers: 77 },
  { id: 'hn', index: 2, city: 'Hà Nội', roomCode: 'S05', roomId: '1798409762581742', maxBet: 5_000_000, initialBalance: INITIAL_BALANCE, seed: 20261229, viewers: 124 },
  { id: 'dn', index: 3, city: 'Đà Nẵng', roomCode: 'S08', roomId: '1798409762583914', maxBet: 10_000_000, initialBalance: INITIAL_BALANCE, seed: 20261230, viewers: 58 },
  { id: 'pq', index: 4, city: 'Phú Quốc', roomCode: 'V01', roomId: '1798409762585608', maxBet: 25_000_000, initialBalance: INITIAL_BALANCE, seed: 20261231, viewers: 203 },
]

export type SpotTone = 'player' | 'banker' | 'tie' | 'gold' | 'purple' | 'neutral'

export type BetType =
  | 'player'
  | 'banker'
  | 'tie'
  | 'playerPair'
  | 'bankerPair'
  | 'eitherPair'
  | 'perfectPair'
  | 'lucky6'
  | 'small'
  | 'big'
  | 'playerDragon'
  | 'bankerDragon'

export interface BetSpot {
  type: BetType
  label: string
  odds: string
  tone: SpotTone
  description: string
}

export const SIDE_BETS: BetSpot[] = [
  { type: 'small', label: 'Bé', odds: '1:1.5', tone: 'neutral', description: 'Cửa thắng có tổng điểm từ 1 đến 4 (không tính Hòa).' },
  { type: 'eitherPair', label: 'Đôi Bất Kỳ', odds: '1:5', tone: 'neutral', description: 'Một trong hai cửa có đôi ở hai lá đầu tiên.' },
  { type: 'playerPair', label: 'Nhà con đôi', odds: '1:11', tone: 'player', description: 'Hai lá đầu tiên của Nhà con có cùng điểm số.' },
  { type: 'lucky6', label: 'Điểm 6 may mắn', odds: '1:12 / 20', tone: 'gold', description: 'Nhà cái thắng với tổng 6 điểm: 2 lá trả 1:12, 3 lá trả 1:20.' },
  { type: 'bankerPair', label: 'Nhà cái đôi', odds: '1:11', tone: 'banker', description: 'Hai lá đầu tiên của Nhà cái có cùng điểm số.' },
  { type: 'perfectPair', label: 'Đôi Hoàn Hảo', odds: '1:25', tone: 'purple', description: 'Hai lá đầu tiên cùng điểm và cùng chất.' },
  { type: 'big', label: 'To', odds: '1:0.5', tone: 'neutral', description: 'Cửa thắng có tổng điểm từ 5 đến 9 (không tính Hòa).' },
]

export const MAIN_BETS: BetSpot[] = [
  { type: 'playerDragon', label: 'Con Long Bảo', odds: '1:1+', tone: 'player', description: 'Nhà con thắng cách biệt từ 4 điểm. Thắng tự nhiên trả 1:1; cách biệt 4–9 trả từ 1:1 đến 1:30.' },
  { type: 'player', label: 'Nhà con', odds: '1:1', tone: 'player', description: 'Nhà con thắng. Khi Hòa, cược được hoàn trả.' },
  { type: 'tie', label: 'Hòa', odds: '1:8', tone: 'tie', description: 'Hai cửa có tổng điểm bằng nhau.' },
  { type: 'banker', label: 'Nhà cái', odds: '1:1', tone: 'banker', description: 'Nhà cái thắng. Khi Hòa, cược được hoàn trả.' },
  { type: 'bankerDragon', label: 'Cái Long Bảo', odds: '1:1+', tone: 'banker', description: 'Nhà cái thắng cách biệt từ 4 điểm. Thắng tự nhiên trả 1:1; cách biệt 4–9 trả từ 1:1 đến 1:30.' },
]

export const ALL_BETS: BetSpot[] = [...MAIN_BETS, ...SIDE_BETS]

export const BET_BY_TYPE = Object.fromEntries(ALL_BETS.map((spot) => [spot.type, spot])) as Record<BetType, BetSpot>

export interface ChipDenomination {
  value: number
  face: string
  tone: SpotTone
}

export const CHIPS: ChipDenomination[] = [
  { value: 10_000, face: '10', tone: 'neutral' },
  { value: 25_000, face: '25', tone: 'tie' },
  { value: 50_000, face: '50', tone: 'player' },
  { value: 100_000, face: '100', tone: 'gold' },
  { value: 500_000, face: '500', tone: 'purple' },
  { value: 1_000_000, face: '1K', tone: 'banker' },
]

export interface SlipSeed {
  id: string
  tableId: string
  side: Side
}

export const SLIP_SEEDS: SlipSeed[] = [
  { id: 'QC07', tableId: '2612285160508', side: 'player' },
  { id: 'EB03', tableId: '261227035EC045', side: 'banker' },
  { id: 'QC02', tableId: '2612285120679', side: 'player' },
  { id: 'S05', tableId: '1798409751978351', side: 'banker' },
]

export function formatMoney(value: number): string {
  const rounded = Math.round(value)
  const sign = rounded < 0 ? '-' : ''
  return sign + Math.abs(rounded).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function formatK(value: number): string {
  if (value === 0) return '0'
  const thousands = value / 1000
  const text = Number.isInteger(thousands) ? formatMoney(thousands) : thousands.toFixed(1).replace('.', ',')
  return `${text}K`
}

export function createShoe(rng: () => number = Math.random, decks = 6): Card[] {
  const shoe: Card[] = []
  for (let deck = 0; deck < decks; deck += 1) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        shoe.push({ rank, suit })
      }
    }
  }
  for (let i = shoe.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[shoe[i], shoe[j]] = [shoe[j], shoe[i]]
  }
  return shoe
}

export function cardValue(card: Card): number {
  if (card.rank === 'A') return 1
  if (card.rank === '10' || card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return 0
  return Number(card.rank)
}

export function handTotal(cards: Card[]): number {
  return cards.reduce((sum, card) => sum + cardValue(card), 0) % 10
}

export function cardLabel(card: Card): string {
  return `${card.rank} ${SUIT_NAME[card.suit]}`
}

export interface RevealStep {
  side: Side
  card: Card
}

export interface HandResult {
  player: Card[]
  banker: Card[]
  playerTotal: number
  bankerTotal: number
  winner: Winner
  margin: number
  playerPair: boolean
  bankerPair: boolean
  perfectPair: boolean
  playerNatural: boolean
  bankerNatural: boolean
  revealOrder: RevealStep[]
  remaining: Card[]
}

function isPair(cards: Card[]): boolean {
  return cards.length >= 2 && cards[0].rank === cards[1].rank
}

function isPerfectPair(cards: Card[]): boolean {
  return isPair(cards) && cards[0].suit === cards[1].suit
}

export function playHand(shoe: Card[]): HandResult {
  const remaining = [...shoe]
  const draw = (): Card => {
    const card = remaining.pop()
    if (!card) throw new Error('Bộ bài đã hết')
    return card
  }

  const player: Card[] = []
  const banker: Card[] = []
  const revealOrder: RevealStep[] = []

  const deal = (side: Side, card: Card) => {
    if (side === 'player') player.push(card)
    else banker.push(card)
    revealOrder.push({ side, card })
  }

  deal('player', draw())
  deal('banker', draw())
  deal('player', draw())
  deal('banker', draw())

  let playerTotal = handTotal(player)
  let bankerTotal = handTotal(banker)

  if (playerTotal < 8 && bankerTotal < 8) {
    let playerThirdValue: number | null = null

    if (playerTotal <= 5) {
      const third = draw()
      deal('player', third)
      playerThirdValue = cardValue(third)
      playerTotal = handTotal(player)
    }

    const bankerDraws =
      playerThirdValue === null
        ? bankerTotal <= 5
        : bankerTotal <= 2 ||
          (bankerTotal === 3 && playerThirdValue !== 8) ||
          (bankerTotal === 4 && playerThirdValue >= 2 && playerThirdValue <= 7) ||
          (bankerTotal === 5 && playerThirdValue >= 4 && playerThirdValue <= 7) ||
          (bankerTotal === 6 && playerThirdValue >= 6 && playerThirdValue <= 7)

    if (bankerDraws) {
      deal('banker', draw())
      bankerTotal = handTotal(banker)
    }
  }

  const winner: Winner = playerTotal > bankerTotal ? 'player' : bankerTotal > playerTotal ? 'banker' : 'tie'

  return {
    player,
    banker,
    playerTotal,
    bankerTotal,
    winner,
    margin: Math.abs(playerTotal - bankerTotal),
    playerPair: isPair(player),
    bankerPair: isPair(banker),
    perfectPair: isPerfectPair(player) || isPerfectPair(banker),
    playerNatural: player.length === 2 && playerTotal >= 8,
    bankerNatural: banker.length === 2 && bankerTotal >= 8,
    revealOrder,
    remaining,
  }
}

export type BetOutcome = 'win' | 'lose' | 'push'

export interface BetResolution {
  outcome: BetOutcome
  profitRate: number
}

const DRAGON_MARGIN_RATES: Record<number, number> = { 4: 1, 5: 2, 6: 4, 7: 6, 8: 10, 9: 30 }

export function resolveBet(type: BetType, hand: HandResult): BetResolution {
  const win = (profitRate: number): BetResolution => ({ outcome: 'win', profitRate })
  const lose: BetResolution = { outcome: 'lose', profitRate: 0 }
  const push: BetResolution = { outcome: 'push', profitRate: 0 }

  const winningTotal = hand.winner === 'player' ? hand.playerTotal : hand.bankerTotal

  const dragon = (side: Side): BetResolution => {
    if (hand.winner !== side) return lose
    const natural = side === 'player' ? hand.playerNatural : hand.bankerNatural
    if (natural) return win(1)
    if (hand.margin < 4) return lose
    return win(DRAGON_MARGIN_RATES[hand.margin] ?? 0)
  }

  switch (type) {
    case 'player':
      return hand.winner === 'player' ? win(1) : hand.winner === 'tie' ? push : lose
    case 'banker':
      return hand.winner === 'banker' ? win(1) : hand.winner === 'tie' ? push : lose
    case 'tie':
      return hand.winner === 'tie' ? win(8) : lose
    case 'playerPair':
      return hand.playerPair ? win(11) : lose
    case 'bankerPair':
      return hand.bankerPair ? win(11) : lose
    case 'eitherPair':
      return hand.playerPair || hand.bankerPair ? win(5) : lose
    case 'perfectPair':
      return hand.perfectPair ? win(25) : lose
    case 'lucky6':
      return hand.winner === 'banker' && hand.bankerTotal === 6 ? win(hand.banker.length === 2 ? 12 : 20) : lose
    case 'small':
      return hand.winner !== 'tie' && winningTotal >= 1 && winningTotal <= 4 ? win(1.5) : lose
    case 'big':
      return hand.winner !== 'tie' && winningTotal >= 5 ? win(0.5) : lose
    case 'playerDragon':
      return dragon('player')
    case 'bankerDragon':
      return dragon('banker')
  }
}

export interface HistoryEntry {
  round: number
  winner: Winner
  playerTotal: number
  bankerTotal: number
}

export interface RoundStats {
  rounds: number
  banker: number
  player: number
  tie: number
}

export function getStats(history: HistoryEntry[]): RoundStats {
  return history.reduce<RoundStats>(
    (stats, entry) => ({
      rounds: stats.rounds + 1,
      banker: stats.banker + (entry.winner === 'banker' ? 1 : 0),
      player: stats.player + (entry.winner === 'player' ? 1 : 0),
      tie: stats.tie + (entry.winner === 'tie' ? 1 : 0),
    }),
    { rounds: 0, banker: 0, player: 0, tie: 0 },
  )
}

export interface BigRoadCell {
  col: number
  row: number
  winner: Side
  ties: number
  tail: number
  latest: boolean
}

export function buildBigRoad(history: HistoryEntry[], maxRows = 6): { cells: BigRoadCell[]; cols: number } {
  const cells: BigRoadCell[] = []
  let col = -1
  let streak = 0
  let previous: Side | null = null

  for (const entry of history) {
    if (entry.winner === 'tie') {
      const last = cells[cells.length - 1]
      if (last) last.ties = Math.min(last.ties + 1, 3)
      continue
    }

    if (entry.winner === previous) {
      streak += 1
      if (streak < maxRows) {
        cells.push({ col, row: streak, winner: entry.winner, ties: 0, tail: 0, latest: false })
      } else {
        const last = cells[cells.length - 1]
        if (last) last.tail += 1
      }
    } else {
      col += 1
      streak = 0
      previous = entry.winner
      cells.push({ col, row: 0, winner: entry.winner, ties: 0, tail: 0, latest: false })
    }
  }

  if (cells.length > 0) cells[cells.length - 1].latest = true
  return { cells, cols: col + 1 }
}

export function bigRoadColumns(history: HistoryEntry[]): Side[][] {
  const columns: Side[][] = []
  let previous: Side | null = null

  for (const entry of history) {
    if (entry.winner === 'tie') continue
    if (entry.winner === previous) {
      columns[columns.length - 1].push(entry.winner)
    } else {
      columns.push([entry.winner])
      previous = entry.winner
    }
  }

  return columns
}

export type DerivedMark = 'red' | 'blue'

export interface DerivedCell {
  col: number
  row: number
  mark: DerivedMark
  latest: boolean
}

export function buildDerivedRoad(columns: Side[][], offset: number, maxRows = 6): { cells: DerivedCell[]; cols: number } {
  const marks: DerivedMark[] = []

  for (let col = offset; col < columns.length; col += 1) {
    const reference = columns[col - offset]
    for (let row = 1; row < columns[col].length; row += 1) {
      marks.push(reference.length > row ? 'red' : 'blue')
    }
  }

  const cells: DerivedCell[] = marks.map((mark, index) => ({
    col: Math.floor(index / maxRows),
    row: index % maxRows,
    mark,
    latest: index === marks.length - 1,
  }))

  return { cells, cols: Math.ceil(marks.length / maxRows) }
}

export function sliceRoad<T extends { col: number }>(cells: T[], cols: number, maxCols: number): T[] {
  const startCol = Math.max(0, cols - maxCols)
  if (startCol === 0) return cells
  return cells
    .filter((cell) => cell.col >= startCol)
    .map((cell) => ({ ...cell, col: cell.col - startCol }))
}
