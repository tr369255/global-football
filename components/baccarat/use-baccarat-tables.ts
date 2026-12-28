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
  /** Mốc thời gian (ms) của bước tự động kế tiếp; 0 nghĩa là chưa hẹn giờ. */
  nextAt: number
}

export interface GameState {
  tables: TableState[]
  activeIndex: number
  now: number
  rulesOpen: boolean
  toast: Toast | null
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
/** Bàn sau bắt đầu lệch 5 giây so với bàn trước để các bàn không trùng nhịp chia bài. */
const STAGGER_SECONDS = 5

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
    nextAt: 0,
  }
}

function createInitialState(): GameState {
  return {
    tables: TABLES.map(createTable),
    activeIndex: 0,
    now: 0,
    rulesOpen: false,
    toast: null,
    toastSeq: 0,
  }
}

function withToast(state: GameState, text: string, tone: ToastTone = 'info'): GameState {
  const id = state.toastSeq + 1
  return { ...state, toast: { id, text, tone }, toastSeq: id }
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

function settleRound(table: TableState, now: number): TableState {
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
    nextAt: now + RESULT_MS,
  }
}

function nextRound(table: TableState, now: number): Beat {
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
    nextAt: now + BET_SECONDS * 1000,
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

function advanceTable(table: TableState, now: number): Beat {
  if (table.nextAt === 0) {
    const stagger = (table.config.index - 1) * STAGGER_SECONDS * 1000
    return { table: { ...table, nextAt: now + BET_SECONDS * 1000 - stagger } }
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
    return { table: settleRound(table, now) }
  }

  return nextRound(table, now)
}

function clock(state: GameState, now: number): GameState {
  let notice: Notice | undefined
  let changed = false

  const tables = state.tables.map((table) => {
    const beat = advanceTable(table, now)
    if (beat.notice) notice = beat.notice
    if (beat.table !== table) changed = true
    return beat.table
  })

  if (!changed && state.now === now) return state
  const next: GameState = { ...state, tables, now }
  return notice ? withToast(next, notice.text, notice.tone) : next
}

function gameReducer(state: GameState, action: GameAction): GameState {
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
      return state.toast && state.toast.id === action.id ? { ...state, toast: null } : state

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

export function useBaccaratTables() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState)

  useEffect(() => {
    const now = Date.now()
    let wait = 1000
    for (const table of state.tables) {
      const due = table.nextAt === 0 ? 0 : table.nextAt - now
      if (due < wait) wait = due
    }
    const timer = window.setTimeout(() => dispatch({ type: 'CLOCK', now: Date.now() }), Math.max(40, wait))
    return () => window.clearTimeout(timer)
  }, [state.tables])

  useEffect(() => {
    if (!state.toast) return undefined
    const toastId = state.toast.id
    const timer = window.setTimeout(() => dispatch({ type: 'DISMISS_TOAST', id: toastId }), 3600)
    return () => window.clearTimeout(timer)
  }, [state.toast])

  return { state, dispatch }
}
