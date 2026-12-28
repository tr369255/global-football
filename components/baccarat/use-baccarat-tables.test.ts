import { describe, expect, it } from 'vitest'
import { BET_SECONDS, TABLES } from '@/lib/baccarat'
import {
  ROUND_MS,
  createInitialState,
  gameReducer,
  nextTickDelay,
  tableCountdown,
  type GameState,
} from './use-baccarat-tables'

const START = 1_700_000_000_000
const STAGGER_MS = 5_000

/** Chạy đồng hồ giống useEffect của hook: mỗi lần state đổi thì hẹn lần CLOCK kế tiếp. */
function runClock(
  state: GameState,
  from: number,
  until: number,
  onTick?: (state: GameState, now: number, previous: GameState) => void,
): GameState {
  let current = state
  let timer = from + nextTickDelay(current.tables, from)
  while (timer <= until) {
    const previous = current
    current = gameReducer(current, { type: 'CLOCK', now: timer })
    onTick?.(current, timer, previous)
    timer += nextTickDelay(current.tables, timer)
  }
  return current
}

function firstTick(): GameState {
  return gameReducer(createInitialState(), { type: 'CLOCK', now: START + 40 })
}

/** Ghi lại thời điểm mỗi bàn bắt đầu chia bài (chuyển sang phase dealing). */
function recordDealStarts(deals: number[][]) {
  return (state: GameState, now: number, previous: GameState) => {
    state.tables.forEach((table, index) => {
      if (table.phase === 'dealing' && previous.tables[index].phase !== 'dealing') deals[index].push(now)
    })
  }
}

describe('nhịp các bàn baccarat', () => {
  it('giữ nguyên độ lệch 5 giây giữa các bàn qua từng ván', () => {
    const deals: number[][] = TABLES.map(() => [])
    const recordDeals = recordDealStarts(deals)
    runClock(firstTick(), START + 40, START + 6 * 60_000, (state, now, previous) => {
      recordDeals(state, now, previous)
      for (const table of state.tables) {
        if (table.phase !== 'betting') continue
        expect(table.nextAt - table.slotAt).toBe(BET_SECONDS * 1000)
        expect(tableCountdown(table, now)).toBeLessThanOrEqual(BET_SECONDS)
      }
    })

    const rounds = 10
    for (const tableDeals of deals) expect(tableDeals.length).toBeGreaterThanOrEqual(rounds)
    for (let round = 0; round < rounds; round += 1) {
      for (let index = 1; index < TABLES.length; index += 1) {
        expect(deals[0][round] - deals[index][round]).toBe(index * STAGGER_MS)
      }
    }
    for (let round = 1; round < rounds; round += 1) {
      expect(deals[0][round] - deals[0][round - 1]).toBe(ROUND_MS)
    }
  })

  it('xác nhận sớm không làm bàn lệch nhịp hay mất 20 giây nhận cược', () => {
    const deals: number[][] = TABLES.map(() => [])
    const recordDeals = recordDealStarts(deals)

    let state = gameReducer(firstTick(), { type: 'PLACE_BET', betType: 'player' })
    const confirmedRound = state.tables[0].round
    const confirmAt = START + 40 + 6_000
    state = runClock(state, START + 40, confirmAt, recordDeals)
    state = gameReducer(state, { type: 'CONFIRM', now: confirmAt })
    expect(state.tables[0].phase).toBe('dealing')

    let nextBettingAt = -1
    let nextBettingCountdown = -1
    runClock(state, confirmAt, START + 200_000, (current, now, previous) => {
      recordDeals(current, now, previous)
      const first = current.tables[0]
      if (first.round === confirmedRound + 1 && first.phase === 'betting' && nextBettingAt < 0) {
        nextBettingAt = now
        nextBettingCountdown = tableCountdown(first, now)
      }
    })

    expect(nextBettingAt).toBe(START + 40 + ROUND_MS)
    expect(nextBettingCountdown).toBe(BET_SECONDS)
    for (let index = 0; index < TABLES.length; index += 1) {
      const ownSlot = START + 40 + BET_SECONDS * 1000 - index * STAGGER_MS
      for (const time of deals[index]) {
        expect((time - ownSlot) % ROUND_MS, `bàn ${index + 1} chia lúc ${time - START}ms`).toBe(0)
      }
    }
  })

  it('mở lại cửa nhận cược đủ 20 giây sau khi tab bị ẩn lâu', () => {
    const resumedAt = START + 40 + 75_000
    const state = gameReducer(firstTick(), { type: 'CLOCK', now: resumedAt })

    let firstDeal = -1
    runClock(state, resumedAt, resumedAt + 120_000, (current, now, previous) => {
      for (const table of current.tables) {
        if (table.phase !== 'betting') continue
        expect(table.nextAt).toBeGreaterThan(now)
        expect(tableCountdown(table, now)).toBeLessThanOrEqual(BET_SECONDS)
      }
      const first = current.tables[0]
      if (firstDeal < 0 && first.phase === 'dealing' && previous.tables[0].phase !== 'dealing') {
        firstDeal = now
      }
    })

    expect(firstDeal).toBe(START + 40 + BET_SECONDS * 1000 + 2 * ROUND_MS)
  })
})

describe('thông báo phiếu tự động', () => {
  it('hiển thị đủ thông báo của mọi bàn cùng bỏ phiếu trong một nhịp', () => {
    const base = firstTick()
    const alignedAt = START + 60_000
    const tables = base.tables.map((table, index) =>
      index < 2
        ? {
            ...table,
            phase: 'result' as const,
            slotAt: alignedAt - ROUND_MS,
            nextAt: alignedAt,
            balance: 0,
            slips: table.slips.map((slip) => ({ ...slip, auto: true })),
          }
        : table,
    )

    const next = gameReducer({ ...base, tables }, { type: 'CLOCK', now: alignedAt })
    expect(next.toasts).toHaveLength(2)
    expect(next.toasts[0].text).toContain('Bàn 1')
    expect(next.toasts[1].text).toContain('Bàn 2')
    expect(next.toasts.every((toast) => toast.tone === 'danger')).toBe(true)

    const withUserToast = gameReducer(next, { type: 'TOAST', text: 'Xin chào' })
    expect(withUserToast.toasts).toHaveLength(3)
    expect(withUserToast.toasts.map((toast) => toast.text)).toContain('Xin chào')

    const latest = withUserToast.toasts[withUserToast.toasts.length - 1]
    const cleared = gameReducer(withUserToast, { type: 'DISMISS_TOAST', id: latest.id })
    expect(cleared.toasts).toHaveLength(0)
  })
})
