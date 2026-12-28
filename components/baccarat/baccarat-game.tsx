'use client'

import { useCallback, useMemo } from 'react'
import { formatMoney, type BetType, type Side } from '@/lib/baccarat'
import { cx } from '@/lib/cx'
import { BeadPlate } from './bead-plate'
import { BetSlipPanel } from './bet-slip-panel'
import { BettingGrid } from './betting-grid'
import { ChipTray } from './chip-tray'
import { DealerStage } from './dealer-stage'
import { RoadMaps } from './road-maps'
import { RulesDialog } from './rules-dialog'
import { Sidebar } from './sidebar'
import { TableSwitcher } from './table-switcher'
import { TopBar } from './top-bar'
import { tableCountdown, useBaccaratTables, type ToastTone } from './use-baccarat-tables'

export function BaccaratGame() {
  const { state, dispatch } = useBaccaratTables()
  const { tables, activeIndex, now, rulesOpen, toasts } = state
  const table = tables[activeIndex]
  const { config, phase, round, balance, chip, pending, hand, revealIndex, history, lastRound, slips } = table
  const countdown = tableCountdown(table, now)

  const visibleSteps = hand ? hand.revealOrder.slice(0, revealIndex) : []
  const playerCards = visibleSteps.filter((step) => step.side === 'player').map((step) => step.card)
  const bankerCards = visibleSteps.filter((step) => step.side === 'banker').map((step) => step.card)

  const totalStake = pending.reduce((sum, bet) => sum + bet.amount, 0)
  const canBet = phase === 'betting'

  const outcomeAnnouncement = useMemo(() => {
    if (!lastRound) return ''
    const { hand: result } = lastRound
    const winnerLabel =
      result.winner === 'player' ? 'Nhà con thắng' : result.winner === 'banker' ? 'Nhà cái thắng' : 'Hòa'
    const netText =
      lastRound.staked === 0
        ? 'Bạn không đặt cược ván này.'
        : lastRound.net >= 0
          ? `Bạn lãi ${formatMoney(lastRound.net)} đồng.`
          : `Bạn mất ${formatMoney(Math.abs(lastRound.net))} đồng.`
    return `Bàn ${config.index}, ván ${lastRound.round}: ${winnerLabel}, ${result.playerTotal} so với ${result.bankerTotal}. ${netText}`
  }, [lastRound, config.index])

  const showToast = useCallback(
    (text: string, tone: ToastTone = 'info') => dispatch({ type: 'TOAST', text, tone }),
    [dispatch],
  )
  const openRules = useCallback(() => dispatch({ type: 'SET_RULES', open: true }), [dispatch])
  const closeRules = useCallback(() => dispatch({ type: 'SET_RULES', open: false }), [dispatch])
  const switchTable = useCallback(
    (index: number) => dispatch({ type: 'SWITCH_TABLE', index, now: Date.now() }),
    [dispatch],
  )
  const placeBet = useCallback((betType: BetType) => dispatch({ type: 'PLACE_BET', betType }), [dispatch])
  const quickBet = useCallback((slipId: string, side: Side) => dispatch({ type: 'QUICK_BET', slipId, side }), [dispatch])
  const setAuto = useCallback((slipId: string, auto: boolean) => dispatch({ type: 'SET_AUTO', slipId, auto }), [dispatch])
  const selectChip = useCallback((value: number) => dispatch({ type: 'SELECT_CHIP', value }), [dispatch])
  const undoBet = useCallback(() => dispatch({ type: 'UNDO_BET' }), [dispatch])
  const clearBets = useCallback(() => dispatch({ type: 'CLEAR_BETS' }), [dispatch])
  const confirmBet = useCallback(() => dispatch({ type: 'CONFIRM', now: Date.now() }), [dispatch])

  return (
    <div className="bc-app">
      <Sidebar balance={balance} tableIndex={config.index} tableCity={config.city} onToast={showToast} />

      <main className="bc-main">
        <TopBar table={config} round={round} phase={phase} onOpenRules={openRules} />
        <TableSwitcher tables={tables} activeIndex={activeIndex} now={now} onSelect={switchTable} />

        <div className="bc-workspace">
          <div className="bc-tableColumn">
            <DealerStage
              table={config}
              round={round}
              phase={phase}
              countdown={countdown}
              playerCards={playerCards}
              bankerCards={bankerCards}
              lastRound={lastRound}
              onOpenRules={openRules}
              onToast={showToast}
            />

            <div className="bc-console">
              <BeadPlate history={history} round={round} />

              <div className="bc-consoleRight">
                <BettingGrid phase={phase} pending={pending} lastRound={lastRound} onPlace={placeBet} />
                <ChipTray
                  chip={chip}
                  totalStake={totalStake}
                  canUndo={canBet && pending.length > 0}
                  canClear={canBet && pending.length > 0}
                  canConfirm={canBet && pending.length > 0}
                  onSelectChip={selectChip}
                  onUndo={undoBet}
                  onClear={clearBets}
                  onConfirm={confirmBet}
                />
              </div>
            </div>
          </div>

          <aside className="bc-aside">
            <BetSlipPanel
              slips={slips}
              chip={chip}
              canBet={canBet}
              tableIndex={config.index}
              onQuickBet={quickBet}
              onToggleAuto={setAuto}
              onOpenRules={openRules}
            />
            <RoadMaps history={history} />
          </aside>
        </div>
      </main>

      <p className="bc-srOnly" aria-live="polite">
        {outcomeAnnouncement}
      </p>

      {toasts.length > 0 ? (
        <div className="bc-toastRegion" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className={cx('bc-flash', 'bc-toast')} data-tone={toast.tone}>
              {toast.text}
            </div>
          ))}
        </div>
      ) : null}

      {rulesOpen ? <RulesDialog onClose={closeRules} /> : null}
    </div>
  )
}
