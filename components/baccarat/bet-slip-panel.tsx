'use client'

import { memo, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronRight, Settings } from 'lucide-react'
import { formatK, formatMoney, type Side } from '@/lib/baccarat'
import type { Slip } from './use-baccarat-tables'

interface BetSlipPanelProps {
  slips: Slip[]
  chip: number
  canBet: boolean
  tableIndex: number
  onQuickBet: (slipId: string, side: Side) => void
  onToggleAuto: (slipId: string, auto: boolean) => void
  onOpenRules: () => void
}

interface SlipCardProps {
  slip: Slip
  chip: number
  canBet: boolean
  onQuickBet: (slipId: string, side: Side) => void
  onToggleAuto: (slipId: string, auto: boolean) => void
}

const SlipCard = memo(function SlipCard({ slip, chip, canBet, onQuickBet, onToggleAuto }: SlipCardProps) {
  const sideLabel = slip.side === 'player' ? 'Nhà con' : 'Nhà cái'

  return (
    <article className="bc-slip">
      <header className="bc-slipHead">
        <span className="bc-slipCode">{slip.id}</span>
        <ArrowRight size={12} aria-hidden="true" />
        <span className="bc-slipBadge" data-side={slip.side}>
          {slip.side === 'player' ? 'Row P' : 'VRow'}
        </span>
        <span className="bc-spacer" />
        <span
          className="bc-slipLosses"
          title={`Phiếu ${slip.id}: thắng ${slip.wins} ván, thua ${slip.losses} ván`}
        >
          {slip.losses}
        </span>
      </header>

      <p className="bc-slipMeta">
        ID:{slip.tableId} <span aria-hidden="true">·</span> Đưa cược nhanh
      </p>

      <div className="bc-slipButtons">
        <button
          type="button"
          className="bc-quickBet"
          data-side="player"
          data-active={slip.side === 'player' ? 'true' : undefined}
          disabled={!canBet}
          aria-label={`Đặt ${formatMoney(chip)} đồng vào Nhà con cho phiếu ${slip.id}`}
          onClick={() => onQuickBet(slip.id, 'player')}
        >
          <span>Nhà con</span>
          <small>1:1</small>
        </button>
        <button
          type="button"
          className="bc-quickBet"
          data-side="banker"
          data-active={slip.side === 'banker' ? 'true' : undefined}
          disabled={!canBet}
          aria-label={`Đặt ${formatMoney(chip)} đồng vào Nhà cái cho phiếu ${slip.id}`}
          onClick={() => onQuickBet(slip.id, 'banker')}
        >
          <span>Nhà cái</span>
          <small>1:1</small>
        </button>
      </div>

      <footer className="bc-slipFoot">
        <button
          type="button"
          role="switch"
          aria-checked={slip.auto}
          aria-labelledby={`slip-auto-label-${slip.id}`}
          className="bc-switch"
          onClick={() => onToggleAuto(slip.id, !slip.auto)}
        >
          <span className="bc-switchKnob" aria-hidden="true" />
        </button>
        <span id={`slip-auto-label-${slip.id}`} className="bc-slipAutoLabel">
          Tự động
        </span>
        {slip.staked > 0 ? (
          <span className="bc-slipStake" title={`Đã đặt ${formatMoney(slip.staked)} đồng trong ván này, theo ${sideLabel}`}>
            {formatK(slip.staked)}
          </span>
        ) : null}
      </footer>
    </article>
  )
})

export function BetSlipPanel({ slips, chip, canBet, tableIndex, onQuickBet, onToggleAuto, onOpenRules }: BetSlipPanelProps) {
  const [collapsed, setCollapsed] = useState(false)
  const autoCount = slips.filter((slip) => slip.auto).length

  return (
    <section className="bc-panel" aria-label={`RoadBet — phiếu cược nhanh bàn ${tableIndex}`}>
      <header className="bc-panelHead">
        <span className="bc-panelTitle">RoadBet</span>
        <span className="bc-counter">{slips.length}</span>
        <span className="bc-panelSub">Phiếu nhanh · Bàn {tableIndex}</span>
        <span className="bc-spacer" />
        <button
          type="button"
          className="bc-iconBtn bc-iconBtnPlain"
          aria-label={collapsed ? 'Mở rộng danh sách phiếu cược' : 'Thu gọn danh sách phiếu cược'}
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? <ChevronRight size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>
        <button
          type="button"
          className="bc-iconBtn bc-iconBtnPlain"
          aria-label="Xem luật chơi và tỷ lệ trả thưởng"
          onClick={onOpenRules}
        >
          <Settings size={16} aria-hidden="true" />
        </button>
      </header>

      {collapsed ? null : (
        <>
          <div className="bc-slipList">
            {slips.map((slip) => (
              <SlipCard
                key={slip.id}
                slip={slip}
                chip={chip}
                canBet={canBet}
                onQuickBet={onQuickBet}
                onToggleAuto={onToggleAuto}
              />
            ))}
          </div>

          <p className="bc-panelFoot">
            {autoCount > 0
              ? `${autoCount} phiếu đang tự động đặt ${formatMoney(chip)} đồng theo chip đang chọn ở mỗi ván mới của bàn này.`
              : 'Bật “Tự động” để phiếu tự đặt cược theo chip đang chọn ở mỗi ván mới của bàn này.'}
          </p>
        </>
      )}
    </section>
  )
}
