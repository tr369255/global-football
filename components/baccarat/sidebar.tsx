'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { FileText, Flame, Globe, House, LayoutGrid, Pencil, RefreshCw, ShieldCheck } from 'lucide-react'
import { formatMoney } from '@/lib/baccarat'
import { cx } from '@/lib/cx'
import type { ToastTone } from './use-baccarat-tables'

interface SidebarProps {
  balance: number
  tableIndex: number
  tableCity: string
  onToast: (text: string, tone?: ToastTone) => void
}

const SIDE_NAV = [
  { id: 'blockchain', label: 'BlockChain', icon: ShieldCheck },
  { id: 'multiplay', label: 'MultiPlay', icon: LayoutGrid },
]

export function Sidebar({ balance, tableIndex, tableCity, onToast }: SidebarProps) {
  const [refreshing, setRefreshing] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  function refreshBalance() {
    setRefreshing(true)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setRefreshing(false), 700)
    onToast(`Số dư bàn ${tableIndex} (${tableCity}): ${formatMoney(balance)} đồng.`, 'success')
  }

  function showUnavailable(label: string) {
    onToast(`Sảnh ${label} chưa có trong bản chơi thử này. Bạn đang ở sảnh Global.`)
  }

  return (
    <aside className="bc-sidebar" aria-label="Thanh điều hướng người chơi">
      <div className="bc-brand">
        <span className="bc-brandMark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M3 8.5 7.2 12 12 4l4.8 8L21 8.5 19.3 18H4.7L3 8.5Zm4.1 11h9.8v1.8H7.1V19.5Z" />
          </svg>
        </span>
        <span className="bc-brandName">HOÀNG GIA</span>
        <span className="bc-brandSub">LIVE</span>
      </div>

      <div className="bc-profile">
        <span className="bc-avatarWrap">
          <Image
            src="/images/avatar.png"
            width={50}
            height={50}
            sizes="50px"
            className="bc-avatar"
            alt="Ảnh đại diện người chơi ZOEJ434717"
          />
          <span className="bc-avatarDot" aria-hidden="true" />
        </span>
        <span className="bc-playerId">
          ZOEJ434717
          <Pencil size={11} aria-hidden="true" />
        </span>
      </div>

      <div className="bc-balance">
        <button
          type="button"
          className="bc-balanceSync"
          aria-label={`Đồng bộ số dư bàn ${tableIndex}: ${formatMoney(balance)} đồng`}
          title="Bấm để đồng bộ số dư"
          onClick={refreshBalance}
        >
          <RefreshCw size={11} className={refreshing ? 'bc-spinning' : undefined} aria-hidden="true" />
          <span className="bc-balanceLabel">Số dư · Bàn {tableIndex}</span>
        </button>
        <strong className="bc-balanceValue">{formatMoney(balance)}</strong>
      </div>

      <nav className="bc-nav" aria-label="Sảnh game">
        <Link href="/" className={cx('bc-navButton', 'bc-navRow')} title="Về trang chủ Global Football">
          <House size={14} aria-hidden="true" />
          <span>Trang chủ</span>
        </Link>

        <button type="button" className={cx('bc-navButton', 'bc-navActive')} aria-current="true">
          <Globe size={16} aria-hidden="true" />
          <span>Global</span>
        </button>

        {SIDE_NAV.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className="bc-navButton" onClick={() => showUnavailable(label)}>
            <Icon size={16} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}

        <button type="button" className={cx('bc-navButton', 'bc-navHot')} onClick={() => showUnavailable('HotUI')}>
          <Flame size={16} aria-hidden="true" />
          <span>HotUI</span>
        </button>

        <button type="button" className={cx('bc-navButton', 'bc-liveShow')} onClick={() => showUnavailable('Live Show')}>
          <Image src="/images/liveshow.png" alt="" fill sizes="80px" className="bc-liveShowImage" />
          <span className="bc-liveShowLabel">LiveShow</span>
        </button>

        <button
          type="button"
          className={cx('bc-navButton', 'bc-navRow')}
          onClick={() => showUnavailable('Báo cáo')}
        >
          <FileText size={14} aria-hidden="true" />
          <span>Báo cáo</span>
        </button>
      </nav>

      <p className="bc-version">Phiên bản: 3.3.6</p>
    </aside>
  )
}
