'use client'

import { useEffect, useReducer } from 'react'
import {
  BET_BY_TYPE,
  BET_SECONDS,
  CHIPS,
  SLIP_SEEDS,
  TABLES,
  createShoe,
  formatMoney,
  playHand,
  resolveBet,
  type BetOutcome,
  type BetType,
  type Card,
  type HandResult,
  type HistoryEntry,
  type Side,
  type TableConfig,
  type Winner,
} from '@/lib/baccarat'

export type Phase = 'betting' | 'dealing' | 'result'

export interface PlacedBet {
  id: string
  type: BetType
  amount: number
  slipId?: string
}

export interface SettledBet extends PlacedBet {
  outcome: BetOutcome
  profitRate: number
  payout: number
}

export interface RoundResult {
  round: number
  hand: HandResult
  bets: SettledBet[]
  staked: number
  returned: number
  net: number
}

export interface Slip {
  id: string
  tableId: string
  side: Side
  auto: boolean
  wins: number
  losses: number
  staked: number
}

export type ToastTone = 'info' | 'success' | 'danger'

export interface Toast {
  id: number
  text: string
  tone: ToastTone
}

export interface TableState {
  config: TableConfig
  balance: number
  phase: Phase
  round: number
  chip: number
  pending: PlacedBet[]
  betSeq: number
  shoe: Card[]
  /** shoe reshuffled with a live random source (per table, per visitor) */
  randomized?: boolean
  hand: HandResult | null
  revealIndex: number
  history: HistoryEntry[]
  lastRound: RoundResult | null
  slips: Slip[]
  /** Mốc bắt đầu cửa nhận cược của ván hiện tại theo nhịp cố định của bàn (ms); 0 nghĩa là chưa hẹn. */
  slotAt: number
  /** Mốc thời gian (ms) của bước tự động kế tiếp; 0 nghĩa là chưa hẹn giờ. */
  nextAt: number
}

export interface GameState {
  tables: TableState[]
  activeIndex: number
  now: number
  rulesOpen: boolean
  toasts: Toast[]
  toastSeq: number
}

export type GameAction =
  | { type: 'CLOCK'; now: number }
  | { type: 'SWITCH_TABLE'; index: number; now: number }
  | { type: 'SELECT_CHIP'; value: number }
  | { type: 'PLACE_BET'; betType: BetType }
  | { type: 'QUICK_BET'; slipId: string; side: Side }
  | { type: 'UNDO_BET' }
  | { type: 'CLEAR_BETS' }
  | { type: 'SET_AUTO'; slipId: string; auto: boolean }
  | { type: 'CONFIRM'; now: number }
  | { type: 'SET_RULES'; open: boolean }
  | { type: 'TOAST'; text: string; tone?: ToastTone }
  | { type: 'DISMISS_TOAST'; id: number }

const REVEAL_MS = 650
const SETTLE_MS = 800
const RESULT_MS = 6500
const TOAST_MS = 3600
/** Bàn sau bắt đầu lệch 5 giây so với bàn trước để các bàn không trùng nhịp chia bài. */
const STAGGER_SECONDS = 5
/** Số lá tối đa của một ván: 2 lá mỗi cửa, cộng tối đa 1 lá rút thêm cho mỗi cửa. */
const MAX_DEAL_CARDS = 6
/** Thời gian dài nhất cho phần chia bài và trả kết quả: lật tối đa 6 lá, chốt bài, xem kết quả. */
const DEAL_RESULT_MS = MAX_DEAL_CARDS * REVEAL_MS + SETTLE_MS + RESULT_MS
/**
 * Độ dài cố định của một ván trên mỗi bàn: đủ 20 giây nhận cược và phần chia bài/trả kết quả dài nhất.
 * Mọi bàn cùng nhịp này nên độ lệch 5 giây giữa các bàn không trôi theo số lá rút được.
 */
export const ROUND_MS = BET_SECONDS * 1000 + DEAL_RESULT_MS

interface Notice {
  text: string
  tone?: ToastTone
}

interface Beat {
  table: TableState
  notice?: Notice
}

function mulberry32(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function seedHistory(count: number, rng: () => number): HistoryEntry[] {
  const history: HistoryEntry[] = []
  for (let index = 0; index < count; index += 1) {
    const roll = rng()
    const winner: Winner = roll < 0.45 ? 'banker' : roll < 0.9 ? 'player' : 'tie'
    let playerTotal: number
    let bankerTotal: number
    if (winner === 'tie') {
      playerTotal = Math.floor(rng() * 10)
      bankerTotal = playerTotal
    } else {
      const winTotal = 1 + Math.floor(rng() * 9)
      const loseTotal = Math.floor(rng() * winTotal)
      playerTotal = winner === 'player' ? winTotal : loseTotal
      bankerTotal = winner === 'banker' ? winTotal : loseTotal
    }
    history.push({ round: index + 1, winner, playerTotal, bankerTotal })
  }
  return history
}

function createTable(config: TableConfig): TableState {
  const rng = mulberry32(config.seed)
  const history = seedHistory(48, rng)
  return {
    config,
    balance: config.initialBalance,
    phase: 'betting',
    round: history.length + 1,
    chip: CHIPS[2].value,
    pending: [],
    betSeq: 0,
    shoe: createShoe(rng),
    hand: null,
    revealIndex: 0,
    history,
    lastRound: null,
    slips: SLIP_SEEDS.map((seed) => ({ ...seed, auto: false, wins: 0, losses: 0, staked: 0 })),
    slotAt: 0,
    nextAt: 0,
  }
}

export function createInitialState(): GameState {
  return {
    tables: TABLES.map(createTable),
    activeIndex: 0,
    now: 0,
    rulesOpen: false,
    toasts: [],
    toastSeq: 0,
  }
}

/** Xếp thêm thông báo vào danh sách đang hiển thị; mỗi thông báo có id riêng để đóng đúng lượt. */
function withToasts(state: GameState, notices: Notice[]): GameState {
  if (notices.length === 0) return state
  let seq = state.toastSeq
  const toasts = notices.map((notice) => {
    seq += 1
    const tone: ToastTone = notice.tone ?? 'info'
    return { id: seq, text: notice.text, tone }
  })
  return { ...state, toasts: [...state.toasts, ...toasts], toastSeq: seq }
}

function withToast(state: GameState, text: string, tone: ToastTone = 'info'): GameState {
  return withToasts(state, [{ text, tone }])
}

function applyBeat(state: GameState, beat: Beat): GameState {
  const tables = state.tables.map((table, index) => (index === state.activeIndex ? beat.table : table))
  const next = { ...state, tables }
  return beat.notice ? withToast(next, beat.notice.text, beat.notice.tone) : next
}

function startDeal(table: TableState, now: number): TableState {
  if (table.phase !== 'betting') return table
  // each table shuffles its own shoe with a live random source, so the 4 tables never share results
  const source = table.randomized && table.shoe.length >= 20 ? table.shoe : createShoe()
  const hand = playHand(source)
  return {
    ...table,
    phase: 'dealing',
    hand,
    revealIndex: 0,
    shoe: hand.remaining,
    randomized: true,
    lastRound: null,
    nextAt: now + REVEAL_MS,
  }
}

function placeBet(table: TableState, type: BetType, slipId?: string): Beat {
  if (table.phase !== 'betting') return { table }
  const amount = table.chip

  if (table.balance < amount) {
    return { table, notice: { text: 'Số dư của bàn này không đủ để đặt cược ở mức chip đang chọn.', tone: 'danger' } }
  }

  const maxBet = table.config.maxBet
  const cellTotal = table.pending.reduce((sum, bet) => (bet.type === type ? sum + bet.amount : sum), 0)
  if (cellTotal + amount > maxBet) {
    return {
      table,
      notice: { text: `${BET_BY_TYPE[type].label} của bàn này đã đạt hạn mức ${formatMoney(maxBet)} mỗi ván.`, tone: 'danger' },
    }
  }

  const betSeq = table.betSeq + 1
  return {
    table: {
      ...table,
      balance: table.balance - amount,
      betSeq,
      pending: [...table.pending, { id: `b${betSeq}`, type, amount, slipId }],
      slips: slipId
        ? table.slips.map((slip) => (slip.id === slipId ? { ...slip, staked: slip.staked + amount } : slip))
        : table.slips,
    },
  }
}

function undoBet(table: TableState): TableState {
  if (table.phase !== 'betting' || table.pending.length === 0) return table
  const removed = table.pending[table.pending.length - 1]
  return {
    ...table,
    balance: table.balance + removed.amount,
    pending: table.pending.slice(0, -1),
    slips: removed.slipId
      ? table.slips.map((slip) =>
          slip.id === removed.slipId ? { ...slip, staked: Math.max(0, slip.staked - removed.amount) } : slip,
        )
      : table.slips,
  }
}

function clearBets(table: TableState): TableState {
  if (table.phase !== 'betting' || table.pending.length === 0) return table
  const refund = table.pending.reduce((sum, bet) => sum + bet.amount, 0)
  return {
    ...table,
    balance: table.balance + refund,
    pending: [],
    slips: table.slips.map((slip) => (slip.staked === 0 ? slip : { ...slip, staked: 0 })),
  }
}

function settleRound(table: TableState): TableState {
  if (table.phase !== 'dealing' || !table.hand) return table
  const hand = table.hand

  const bets: SettledBet[] = table.pending.map((bet) => {
    const resolution = resolveBet(bet.type, hand)
    const payout =
      resolution.outcome === 'win'
        ? Math.round(bet.amount * (1 + resolution.profitRate))
        : resolution.outcome === 'push'
          ? bet.amount
          : 0
    return { ...bet, outcome: resolution.outcome, profitRate: resolution.profitRate, payout }
  })

  const staked = bets.reduce((sum, bet) => sum + bet.amount, 0)
  const returned = bets.reduce((sum, bet) => sum + bet.payout, 0)

  const slips = table.slips.map((slip) => {
    const slipBets = bets.filter((bet) => bet.slipId === slip.id)
    if (slipBets.length === 0) return slip
    const won = slipBets.some((bet) => bet.outcome === 'win')
    const lost = slipBets.some((bet) => bet.outcome === 'lose')
    return {
      ...slip,
      wins: won ? slip.wins + 1 : slip.wins,
      losses: lost ? slip.losses + 1 : slip.losses,
    }
  })

  const entry: HistoryEntry = {
    round: table.round,
    winner: hand.winner,
    playerTotal: hand.playerTotal,
    bankerTotal: hand.bankerTotal,
  }

  return {
    ...table,
    phase: 'result',
    balance: table.balance + returned,
    history: [...table.history, entry],
    slips,
    lastRound: {
      round: table.round,
      hand,
      bets,
      staked,
      returned,
      net: returned - staked,
    },
    nextAt: table.slotAt + ROUND_MS,
  }
}

function nextRound(table: TableState, slotAt: number): Beat {
  const shoe = table.shoe.length >= 24 ? table.shoe : createShoe()
  const maxBet = table.config.maxBet
  let balance = table.balance
  let betSeq = table.betSeq
  let skipped = 0
  const pending: PlacedBet[] = []

  const slips = table.slips.map((slip) => {
    const reset: Slip = { ...slip, staked: 0 }
    if (!slip.auto) return reset

    const cellTotal = pending.reduce((sum, bet) => (bet.type === slip.side ? sum + bet.amount : sum), 0)
    if (balance < table.chip || cellTotal + table.chip > maxBet) {
      skipped += 1
      return reset
    }

    balance -= table.chip
    betSeq += 1
    pending.push({ id: `b${betSeq}`, type: slip.side, amount: table.chip, slipId: slip.id })
    reset.staked = table.chip
    return reset
  })

  const next: TableState = {
    ...table,
    balance,
    betSeq,
    shoe,
    slips,
    phase: 'betting',
    round: table.round + 1,
    pending,
    hand: null,
    revealIndex: 0,
    lastRound: null,
    slotAt,
    nextAt: slotAt + BET_SECONDS * 1000,
  }

  if (skipped > 0) {
    return {
      table: next,
      notice: {
        text: `Bàn ${table.config.index} · ${skipped} phiếu tự động chưa đặt được do thiếu số dư hoặc chạm hạn mức.`,
        tone: 'danger',
      },
    }
  }
  return { table: next }
}

/** Mốc mở ván kế tiếp của bàn, giữ đúng pha lệch; bỏ qua cửa nhận cược đã trôi qua trọn (vd. tab bị ẩn lâu). */
function nextRoundSlot(slotAt: number, now: number): number {
  let next = slotAt + ROUND_MS
  while (next + BET_SECONDS * 1000 <= now) next += ROUND_MS
  return next
}

function advanceTable(table: TableState, now: number): Beat {
  if (table.nextAt === 0) {
    const slotAt = now - (table.config.index - 1) * STAGGER_SECONDS * 1000
    return { table: { ...table, slotAt, nextAt: slotAt + BET_SECONDS * 1000 } }
  }
  if (now < table.nextAt) return { table }

  if (table.phase === 'betting') return { table: startDeal(table, now) }

  if (table.phase === 'dealing') {
    if (!table.hand) return { table }
    const totalCards = table.hand.revealOrder.length
    if (table.revealIndex < totalCards) {
      const revealIndex = table.revealIndex + 1
      return { table: { ...table, revealIndex, nextAt: now + (revealIndex >= totalCards ? SETTLE_MS : REVEAL_MS) } }
    }
    return { table: settleRound(table) }
  }

  const slotAt = nextRoundSlot(table.slotAt, now)
  if (slotAt > now) return { table: { ...table, nextAt: slotAt } }
  return nextRound(table, slotAt)
}

function clock(state: GameState, now: number): GameState {
  const notices: Notice[] = []
  let changed = false

  const tables = state.tables.map((table) => {
    const beat = advanceTable(table, now)
    if (beat.notice) notices.push(beat.notice)
    if (beat.table !== table) changed = true
    return beat.table
  })

  if (!changed && state.now === now) return state
  return withToasts({ ...state, tables, now }, notices)
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  const active = state.tables[state.activeIndex]

  switch (action.type) {
    case 'CLOCK':
      return clock(state, action.now)

    case 'SWITCH_TABLE': {
      if (action.index === state.activeIndex || !state.tables[action.index]) return state
      return { ...state, activeIndex: action.index, now: action.now }
    }

    case 'SELECT_CHIP':
      return applyBeat(state, { table: { ...active, chip: action.value } })

    case 'PLACE_BET':
      return applyBeat(state, placeBet(active, action.betType))

    case 'QUICK_BET': {
      if (active.phase !== 'betting') return state
      const slip = active.slips.find((item) => item.id === action.slipId)
      if (!slip) return state
      if (slip.side === action.side) return applyBeat(state, placeBet(active, action.side, slip.id))
      const switched: TableState = {
        ...active,
        slips: active.slips.map((item) => (item.id === slip.id ? { ...item, side: action.side } : item)),
      }
      const beat = placeBet(switched, action.side, slip.id)
      if (beat.table === switched) return applyBeat(state, { table: active, notice: beat.notice })
      return applyBeat(state, beat)
    }

    case 'UNDO_BET':
      return applyBeat(state, { table: undoBet(active) })

    case 'CLEAR_BETS':
      return applyBeat(state, { table: clearBets(active) })

    case 'SET_AUTO': {
      const slip = active.slips.find((item) => item.id === action.slipId)
      if (!slip || slip.auto === action.auto) return state
      const next = applyBeat(state, {
        table: { ...active, slips: active.slips.map((item) => (item.id === slip.id ? { ...item, auto: action.auto } : item)) },
      })
      if (!action.auto) return withToast(next, `Bàn ${active.config.index}: đã tắt tự động cho phiếu ${slip.id}.`)
      const sideLabel = slip.side === 'player' ? 'Nhà con' : 'Nhà cái'
      return withToast(
        next,
        `Phiếu ${slip.id} (bàn ${active.config.index}) sẽ tự đặt ${formatMoney(active.chip)} vào ${sideLabel} ở mỗi ván mới.`,
      )
    }

    case 'CONFIRM':
      return active.pending.length > 0 ? applyBeat(state, { table: startDeal(active, action.now) }) : state

    case 'SET_RULES':
      return { ...state, rulesOpen: action.open }

    case 'TOAST':
      return withToast(state, action.text, action.tone ?? 'info')

    case 'DISMISS_TOAST':
      // Thông báo được xếp theo id tăng dần nên hết giờ thì đóng cả cụm đang hiển thị tính tới id này.
      return state.toasts.some((toast) => toast.id <= action.id)
        ? { ...state, toasts: state.toasts.filter((toast) => toast.id > action.id) }
        : state

    default:
      return state
  }
}

/** Số giây còn lại để đặt cược của một bàn (0 khi bàn đang chia bài hoặc trả kết quả). */
export function tableCountdown(table: TableState, now: number): number {
  if (table.phase !== 'betting') return 0
  if (table.nextAt === 0 || now === 0) return BET_SECONDS - (table.config.index - 1) * STAGGER_SECONDS
  return Math.max(0, Math.ceil((table.nextAt - now) / 1000))
}

/** Độ trễ tới lần cập nhật kế tiếp: mốc sớm nhất sắp tới, tối đa 1 giây để đồng hồ đếm luôn mới. */
export function nextTickDelay(tables: TableState[], now: number): number {
  let wait = 1000
  for (const table of tables) {
    const due = table.nextAt === 0 ? 0 : table.nextAt - now
    if (due < wait) wait = due
  }
  return Math.max(40, wait)
}

export function useBaccaratTables() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState)

  useEffect(() => {
    const timer = window.setTimeout(
      () => dispatch({ type: 'CLOCK', now: Date.now() }),
      nextTickDelay(state.tables, Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [state.tables])

  useEffect(() => {
    const latest = state.toasts[state.toasts.length - 1]
    if (!latest) return undefined
    const timer = window.setTimeout(() => dispatch({ type: 'DISMISS_TOAST', id: latest.id }), TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [state.toasts])

  return { state, dispatch }
}
