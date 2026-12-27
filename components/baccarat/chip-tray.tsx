import { Check, Undo2, X } from 'lucide-react'
import { CHIPS, formatMoney } from '@/lib/baccarat'

interface ChipTrayProps {
  chip: number
  totalStake: number
  canUndo: boolean
  canClear: boolean
  canConfirm: boolean
  onSelectChip: (value: number) => void
  onUndo: () => void
  onClear: () => void
  onConfirm: () => void
}

export function ChipTray({
  chip,
  totalStake,
  canUndo,
  canClear,
  canConfirm,
  onSelectChip,
  onUndo,
  onClear,
  onConfirm,
}: ChipTrayProps) {
  return (
    <div className="bc-tray">
      <div className="bc-chips" role="group" aria-label="Chọn mệnh giá chip">
        {CHIPS.map((item) => (
          <button
            key={item.value}
            type="button"
            className="bc-chipButton"
            aria-pressed={chip === item.value}
            aria-label={`Chip ${formatMoney(item.value)} đồng`}
            onClick={() => onSelectChip(item.value)}
          >
            <span className="bc-chip" data-tone={item.tone} aria-hidden="true">
              {item.face}
            </span>
          </button>
        ))}
      </div>

      <div className="bc-trayActions">
        <span className="bc-totalStake">
          Tổng cược <b>{formatMoney(totalStake)}</b>
        </span>
        <button
          type="button"
          className="bc-iconBtn"
          aria-label="Hoàn tác lần đặt cược gần nhất"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="bc-iconBtn"
          aria-label="Hủy toàn bộ cược trong ván này"
          disabled={!canClear}
          onClick={onClear}
        >
          <X size={16} aria-hidden="true" />
        </button>
        <button type="button" className="bc-btn bc-btnPrimary" disabled={!canConfirm} onClick={onConfirm}>
          <Check size={15} aria-hidden="true" />
          Đặt cược
        </button>
      </div>
    </div>
  )
}
