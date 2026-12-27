import { MAIN_BETS, SIDE_BETS, formatK, formatMoney, type BetSpot, type BetType } from '@/lib/baccarat'
import { cx } from '@/lib/cx'
import type { Phase, PlacedBet, RoundResult, SettledBet } from './use-baccarat-tables'

type CellOutcome = 'win' | 'push' | 'lose'

function cellOutcome(bets: SettledBet[]): CellOutcome | undefined {
  if (bets.length === 0) return undefined
  if (bets.some((bet) => bet.outcome === 'win')) return 'win'
  if (bets.every((bet) => bet.outcome === 'push')) return 'push'
  return 'lose'
}

interface BetSpotButtonProps {
  spot: BetSpot
  amount: number
  gain: number
  outcome?: CellOutcome
  dragon: boolean
  canBet: boolean
  onPlace: (type: BetType) => void
}

function BetSpotButton({ spot, amount, gain, outcome, dragon, canBet, onPlace }: BetSpotButtonProps) {
  return (
    <button
      type="button"
      className={cx('bc-spot', dragon && 'bc-spotDragon')}
      data-tone={spot.tone}
      data-outcome={outcome}
      disabled={!canBet}
      onClick={() => onPlace(spot.type)}
      aria-label={`${spot.label}, tỷ lệ ${spot.odds}${amount > 0 ? `, đã đặt ${formatMoney(amount)} đồng` : ''}`}
      title={spot.description}
    >
      <span className="bc-spotLabel">{spot.label}</span>
      <span className="bc-spotOdds">{spot.odds}</span>
      {gain > 0 && outcome === 'win' ? <span className="bc-spotGain">+{formatK(gain)}</span> : null}
      {amount > 0 ? (
        <span className="bc-spotStake">
          <span className="bc-chipDot" aria-hidden="true" />
          {formatK(amount)}
        </span>
      ) : null}
    </button>
  )
}

interface BettingGridProps {
  phase: Phase
  pending: PlacedBet[]
  lastRound: RoundResult | null
  onPlace: (type: BetType) => void
}

export function BettingGrid({ phase, pending, lastRound, onPlace }: BettingGridProps) {
  const totals = new Map<BetType, number>()
  for (const bet of pending) {
    totals.set(bet.type, (totals.get(bet.type) ?? 0) + bet.amount)
  }

  const settledByType = new Map<BetType, SettledBet[]>()
  if (phase === 'result' && lastRound) {
    for (const bet of lastRound.bets) {
      const list = settledByType.get(bet.type) ?? []
      list.push(bet)
      settledByType.set(bet.type, list)
    }
  }

  const canBet = phase === 'betting'

  function renderSpot(spot: BetSpot, dragon: boolean) {
    const settled = settledByType.get(spot.type) ?? []
    const gain = settled.reduce((sum, bet) => sum + (bet.outcome === 'win' ? bet.payout - bet.amount : 0), 0)
    return (
      <BetSpotButton
        key={spot.type}
        spot={spot}
        amount={totals.get(spot.type) ?? 0}
        gain={gain}
        outcome={cellOutcome(settled)}
        dragon={dragon}
        canBet={canBet}
        onPlace={onPlace}
      />
    )
  }

  return (
    <div className="bc-betPanel">
      <div className={cx('bc-betRow', 'bc-betRowSide')} role="group" aria-label="Cược phụ">
        {SIDE_BETS.map((spot) => renderSpot(spot, false))}
      </div>
      <div className={cx('bc-betRow', 'bc-betRowMain')} role="group" aria-label="Cược chính">
        {MAIN_BETS.map((spot) => renderSpot(spot, spot.type === 'playerDragon' || spot.type === 'bankerDragon'))}
      </div>
    </div>
  )
}
