import { Gem } from 'lucide-react'
import {
  bigRoadColumns,
  buildBigRoad,
  buildDerivedRoad,
  sliceRoad,
  type BigRoadCell,
  type DerivedCell,
  type HistoryEntry,
} from '@/lib/baccarat'
import { cx } from '@/lib/cx'

const ROWS = 6
const BIG_COLS = 14
const MINI_COLS = 9
const ROACH_COLS = 14

const WINNER_NAME = { player: 'Nhà con', banker: 'Nhà cái', tie: 'Hòa' } as const

function gridStyle(cols: number, cellPx: number) {
  return {
    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${ROWS}, ${cellPx}px)`,
  }
}

function MiniRoad({
  data,
  cols,
  cellPx,
  variant,
}: {
  data: { cells: DerivedCell[]; cols: number }
  cols: number
  cellPx: number
  variant: 'ring' | 'slash'
}) {
  const visible = sliceRoad(data.cells, data.cols, cols)

  return (
    <div className="bc-roadGrid" style={gridStyle(cols, cellPx)} aria-hidden="true">
      {visible.map((cell) => (
        <span
          key={`${cell.col}-${cell.row}`}
          className="bc-miniSpot"
          data-mark={cell.mark}
          data-latest={cell.latest ? 'true' : undefined}
          style={{ gridColumn: cell.col + 1, gridRow: cell.row + 1 }}
        >
          {variant === 'ring' ? <span className="bc-miniDot" /> : <span className="bc-miniSlash" />}
        </span>
      ))}
    </div>
  )
}

function BigRoad({ cells }: { cells: BigRoadCell[] }) {
  return (
    <div className="bc-roadGrid" style={{ gridTemplateColumns: `repeat(${BIG_COLS}, minmax(0, 1fr))` }} aria-hidden="true">
      {cells.map((cell) => (
        <span
          key={`${cell.col}-${cell.row}`}
          className="bc-roadSpot"
          data-winner={cell.winner}
          data-latest={cell.latest ? 'true' : undefined}
          style={{ gridColumn: cell.col + 1, gridRow: cell.row + 1 }}
        >
          <span className="bc-roadDot" />
          {cell.ties > 0 ? <span className="bc-tieMark" /> : null}
          {cell.tail > 0 ? <span className="bc-roadTail">+{cell.tail}</span> : null}
        </span>
      ))}
    </div>
  )
}

export function RoadMaps({ history }: { history: HistoryEntry[] }) {
  const columns = bigRoadColumns(history)
  const big = buildBigRoad(history, ROWS)
  const bigVisible = sliceRoad(big.cells, big.cols, BIG_COLS)
  const bigEyeBoy = buildDerivedRoad(columns, 1, ROWS)
  const smallRoad = buildDerivedRoad(columns, 2, ROWS)
  const cockroach = buildDerivedRoad(columns, 3, ROWS)
  const latest = history[history.length - 1]
  const latestText = latest ? `${WINNER_NAME[latest.winner]} ${latest.playerTotal}–${latest.bankerTotal}` : 'chưa có'

  return (
    <section className="bc-roads" aria-label="Bảng cầu Baccarat">
      <header className="bc-roadsHead">
        <span className="bc-panelTitle">Classic</span>
        <Gem size={12} className="bc-roadsDiamond" aria-hidden="true" />
        <span className="bc-roadsLegend" aria-hidden="true">
          <span className="bc-legendDot" data-tone="banker" />
          <span className="bc-legendDot" data-tone="player" />
          <span className="bc-legendDot" data-tone="tie" />
        </span>
        <span className="bc-srOnly">Chú thích: đỏ là Nhà cái, xanh là Nhà con, xanh lá là Hòa.</span>
      </header>

      <div
        className={cx('bc-roadSection', 'bc-roadSectionFill')}
        role="img"
        aria-label={`Cầu lớn: ${big.cells.length} ô đã ghi, kết quả mới nhất ${latestText}`}
      >
        <span className="bc-roadLabel">Cầu lớn</span>
        <BigRoad cells={bigVisible} />
      </div>

      <div className="bc-derivedRow">
        <div className="bc-roadSection" role="img" aria-label={`Big Eye Boy: ${bigEyeBoy.cells.length} ô`}>
          <span className="bc-roadLabel">Big Eye Boy</span>
          <MiniRoad data={bigEyeBoy} cols={MINI_COLS} cellPx={8} variant="ring" />
        </div>
        <div className="bc-roadSection" role="img" aria-label={`Small Road: ${smallRoad.cells.length} ô`}>
          <span className="bc-roadLabel">Small Road</span>
          <MiniRoad data={smallRoad} cols={MINI_COLS} cellPx={8} variant="ring" />
        </div>
      </div>

      <div className="bc-roadSection" role="img" aria-label={`Cockroach Pig: ${cockroach.cells.length} ô`}>
        <span className="bc-roadLabel">Cockroach Pig</span>
        <MiniRoad data={cockroach} cols={ROACH_COLS} cellPx={7} variant="slash" />
      </div>
    </section>
  )
}
