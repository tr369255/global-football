import { getStats, type HistoryEntry, type Winner } from '@/lib/baccarat'
import { cx } from '@/lib/cx'

const COLUMNS = 9
const ROWS = 6
const CAPACITY = COLUMNS * ROWS

const LETTER: Record<Winner, string> = { player: 'P', banker: 'B', tie: 'T' }
const WINNER_LABEL: Record<Winner, string> = { player: 'Nhà con thắng', banker: 'Nhà cái thắng', tie: 'Hòa' }

export function BeadPlate({ history, round }: { history: HistoryEntry[]; round: number }) {
  const stats = getStats(history)
  const visible = history.slice(-CAPACITY)
  const blanks = CAPACITY - visible.length

  return (
    <section className="bc-beadPlate" aria-label="Bảng lịch sử kết quả các ván">
      <header className="bc-beadStats">
        <span className="bc-statChip" data-tone="banker">
          B <b>{stats.banker}</b>
        </span>
        <span className="bc-statChip" data-tone="player">
          P <b>{stats.player}</b>
        </span>
        <span className="bc-statChip" data-tone="tie">
          T <b>{stats.tie}</b>
        </span>
        <span className="bc-beadRound">
          Ván <b>#{round}</b>
        </span>
      </header>

      <ol className="bc-beadGrid" aria-label={`${visible.length} ván gần nhất, cũ nhất ở trên cùng`}>
        {Array.from({ length: blanks }).map((_, index) => (
          <li key={`blank-${index}`} className="bc-beadEmpty" aria-hidden="true" />
        ))}
        {visible.map((entry, index) => {
          const isLatest = index === visible.length - 1
          const summary = `Ván ${entry.round}: ${WINNER_LABEL[entry.winner]} ${entry.playerTotal}–${entry.bankerTotal}`
          return (
            <li key={entry.round} className={cx('bc-beadCell', isLatest && 'bc-beadLatest')} title={summary}>
              <span className="bc-beadDot" data-winner={entry.winner} aria-hidden="true">
                {LETTER[entry.winner]}
              </span>
              <span className="bc-srOnly">{summary}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
