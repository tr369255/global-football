import { CircleHelp, Radio } from 'lucide-react'
import { formatMoney, type TableConfig } from '@/lib/baccarat'
import type { Phase } from './use-baccarat-tables'

const PHASE_TEXT: Record<Phase, string> = {
  betting: 'Đang nhận cược',
  dealing: 'Đang chia bài',
  result: 'Công bố kết quả',
}

interface TopBarProps {
  table: TableConfig
  round: number
  phase: Phase
  onOpenRules: () => void
}

export function TopBar({ table, round, phase, onOpenRules }: TopBarProps) {
  return (
    <header className="bc-topBar">
      <div className="bc-topBarLeft">
        <span className="bc-liveBadge">
          <Radio size={12} aria-hidden="true" />
          TRỰC TIẾP
        </span>
        <h1 className="bc-topBarTitle">Baccarat {table.roomCode}</h1>
        <span className="bc-topBarMeta">
          Bàn {table.index} · {table.city} · Ván #{round} · {PHASE_TEXT[phase]} ·{' '}
          <span className="bc-topBarMetaExtra">Bộ bài 6 bộ · </span>
          Hạn mức 10K – {formatMoney(table.maxBet)}
        </span>
      </div>
      <div className="bc-topBarRight">
        <span className="bc-label">Chơi thử · tiền ảo</span>
        <button type="button" className="bc-btn" onClick={onOpenRules}>
          <CircleHelp size={15} aria-hidden="true" />
          Luật chơi
        </button>
      </div>
    </header>
  )
}
