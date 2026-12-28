import { SUIT_SYMBOL, cardLabel, type Card } from '@/lib/baccarat'
import { cx } from '@/lib/cx'

export function PlayingCard({ card }: { card: Card }) {
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds'
  const symbol = SUIT_SYMBOL[card.suit]

  return (
    <span className={cx('bc-card', isRed && 'bc-cardRed')} role="img" aria-label={`Lá ${cardLabel(card)}`}>
      <span className="bc-cardCorner" aria-hidden="true">
        <span>{card.rank}</span>
        <span>{symbol}</span>
      </span>
      <span className="bc-cardPip" aria-hidden="true">
        {symbol}
      </span>
    </span>
  )
}
