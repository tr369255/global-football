import { formatMoney } from '@/lib/baccarat'
import { tableCountdown, type Phase, type TableState } from './use-baccarat-tables'

const PHASE_TEXT: Record<Phase, string> = { betting: 'Nhận cược', dealing: 'Chia bài', result: 'Kết quả' }

interface TableSwitcherProps {
  tables: TableState[]
  activeIndex: number
  now: number
  onSelect: (index: number) => void
}

export function TableSwitcher({ tables, activeIndex, now, onSelect }: TableSwitcherProps) {
  return (
    <div className="bc-tableBar" role="group" aria-label="Chọn bàn chơi, mỗi bàn có số dư riêng">
      {tables.map((table, index) => {
        const active = index === activeIndex
        const countdown = tableCountdown(table, now)
        const status = table.phase === 'betting' ? `${PHASE_TEXT.betting} ${countdown}s` : PHASE_TEXT[table.phase]
        const { config } = table
        return (
          <button
            key={config.id}
            type="button"
            className="bc-tableTab"
            aria-pressed={active}
            aria-label={`Bàn ${config.index} ${config.city}: ${status}, ván ${table.round}, số dư ${formatMoney(table.balance)} đồng`}
            onClick={() => onSelect(index)}
          >
            <span className="bc-tableTabHead">
              <span className="bc-tableTabName">
                Bàn {config.index} · {config.city}
              </span>
              <span className="bc-tableTabStatus" data-phase={table.phase}>
                {status}
              </span>
            </span>
            <span className="bc-tableTabMeta">
              <span>
                Ván #{table.round} · {config.roomCode}
              </span>
              <span className="bc-tableTabBalance">{formatMoney(table.balance)}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
