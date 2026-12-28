'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { CircleHelp, Gift, Maximize, Minimize, Settings, Timer, Users, Volume2, VolumeX } from 'lucide-react'
import {
  BET_SECONDS,
  formatMoney,
  handTotal,
  SUIT_NAME,
  type Card,
  type RevealStep,
  type Side,
  type TableConfig,
} from '@/lib/baccarat'
import { cx } from '@/lib/cx'
import { PlayingCard } from './playing-card'
import type { Phase, RoundResult, ToastTone } from './use-baccarat-tables'

const RING_RADIUS = 33
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

// ảnh sân khấu gốc và cách nó được căn (object-position: center 42% trong CSS)
const FOOTAGE = { width: 1344, height: 756, posX: 0.5, posY: 0.42 }
// điểm trên ảnh trùng với khay bài người chia cầm (toạ độ 0–1 theo ảnh)
const SHOE = { u: 0.745, v: 0.695 }

function footagePoint(stageWidth: number, stageHeight: number, u: number, v: number) {
  const scale = Math.max(stageWidth / FOOTAGE.width, stageHeight / FOOTAGE.height)
  const width = FOOTAGE.width * scale
  const height = FOOTAGE.height * scale
  return {
    x: (stageWidth - width) * FOOTAGE.posX + u * width,
    y: (stageHeight - height) * FOOTAGE.posY + v * height,
  }
}

const PHASE_LABEL: Record<Phase, string> = {
  betting: 'Đặt cược',
  dealing: 'Chia bài',
  result: 'Kết quả',
}

function TimerRing({ phase, countdown }: { phase: Phase; countdown: number }) {
  const progress = phase === 'betting' ? Math.max(0, countdown) / BET_SECONDS : 1

  return (
    <div className="bc-timerWrap">
      <div
        className="bc-timer"
        data-phase={phase}
        role="timer"
        aria-label={phase === 'betting' ? `Còn ${countdown} giây để đặt cược` : PHASE_LABEL[phase]}
      >
        <svg viewBox="0 0 76 76" aria-hidden="true">
          <circle className="bc-timerTrack" cx="38" cy="38" r={RING_RADIUS} fill="none" strokeWidth="5" />
          <circle
            className="bc-timerProgress"
            cx="38"
            cy="38"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="5"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
          />
        </svg>
        <span className="bc-timerValue">{phase === 'betting' ? countdown : phase === 'dealing' ? '…' : '✓'}</span>
      </div>
      <span className="bc-timerLabel" data-phase={phase}>
        {PHASE_LABEL[phase]}
      </span>
    </div>
  )
}

interface HandSlotProps {
  side: Side
  cards: Card[]
  result?: 'win' | 'lose' | 'tie'
}

function HandSlot({ side, cards, result }: HandSlotProps) {
  const total = cards.length >= 2 ? handTotal(cards) : null
  const placeholders = Math.max(0, 2 - cards.length)

  return (
    <div className="bc-handSlot" data-side={side} data-result={result}>
      <div className="bc-handHead">
        <span className="bc-handName">{side === 'player' ? 'NHÀ CON' : 'NHÀ CÁI'}</span>
        <span
          key={total ?? 'empty'}
          className="bc-handTotal"
          data-side={side}
          data-empty={total === null ? 'true' : undefined}
        >
          {total === null ? '–' : total}
        </span>
      </div>
      <div className="bc-handCards">
        {cards.map((card, index) => (
          <span key={`${card.rank}-${card.suit}-${index}`} className="bc-cardFrame" data-deal-slot={`${side}-${index}`}>
            <PlayingCard card={card} />
          </span>
        ))}
        {Array.from({ length: placeholders }).map((_, index) => (
          <span key={`slot-${index}`} className="bc-cardSlot" aria-hidden="true" />
        ))}
      </div>
    </div>
  )
}

interface DealerStageProps {
  table: TableConfig
  round: number
  phase: Phase
  countdown: number
  playerCards: Card[]
  bankerCards: Card[]
  steps: RevealStep[]
  lastRound: RoundResult | null
  onOpenRules: () => void
  onToast: (text: string, tone?: ToastTone) => void
}

const WINNER_TITLE = {
  player: 'NHÀ CON THẮNG',
  banker: 'NHÀ CÁI THẮNG',
  tie: 'HÒA',
} as const

const VOICE_RANK: Record<Card['rank'], string> = {
  A: 'át',
  '2': 'hai',
  '3': 'ba',
  '4': 'bốn',
  '5': 'năm',
  '6': 'sáu',
  '7': 'bảy',
  '8': 'tám',
  '9': 'chín',
  '10': 'mười',
  J: 'bồi',
  Q: 'đầm',
  K: 'già',
}

function speakVietnamese(text: string, onToast: (text: string, tone?: ToastTone) => void) {
  if (!('speechSynthesis' in window)) {
    onToast('Trình duyệt này không hỗ trợ giọng đọc tự động.', 'danger')
    return
  }

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'vi-VN'
  utterance.rate = 1.1
  utterance.onerror = (event) => {
    if (event.error === 'canceled' || event.error === 'interrupted') return
    onToast('Không phát được giọng đọc. Hãy kiểm tra âm lượng và giọng đọc của thiết bị.', 'danger')
  }
  window.speechSynthesis.speak(utterance)
}

export function DealerStage({
  table,
  round,
  phase,
  countdown,
  playerCards,
  bankerCards,
  steps,
  lastRound,
  onOpenRules,
  onToast,
}: DealerStageProps) {
  const stageRef = useRef<HTMLElement>(null)
  const footageRef = useRef<HTMLDivElement>(null)
  const flightCardRef = useRef<HTMLSpanElement>(null)
  const flightAnimRef = useRef<Animation | null>(null)
  const dealtCountRef = useRef(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const announcedRef = useRef({
    tableId: table.id,
    round,
    playerCards: 0,
    bankerCards: 0,
    resultRound: 0,
  })

  useEffect(() => {
    if (phase !== 'dealing' || steps.length === 0) {
      dealtCountRef.current = 0
      return
    }
    if (steps.length === dealtCountRef.current) return
    dealtCountRef.current = steps.length

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    footageRef.current?.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(1.004)' },
        { transform: 'translate3d(-7px, 5px, 0) scale(1.024)', offset: 0.42 },
        { transform: 'translate3d(0, 0, 0) scale(1.004)' },
      ],
      { duration: 620, easing: 'cubic-bezier(0.32, 0.72, 0.32, 1)' },
    )

    const stage = stageRef.current
    const flightCard = flightCardRef.current
    const step = steps[steps.length - 1]
    const slotIndex = steps.filter((item) => item.side === step.side).length - 1
    const slot = stage?.querySelector<HTMLElement>(`[data-deal-slot="${step.side}-${slotIndex}"]`)
    if (!stage || !slot || !flightCard) return

    const stageRect = stage.getBoundingClientRect()
    const slotRect = slot.getBoundingClientRect()
    const origin = footagePoint(stageRect.width, stageRect.height, SHOE.u, SHOE.v)
    const width = slotRect.width
    const height = slotRect.height
    const fromX = origin.x - width / 2 - stage.clientLeft
    const fromY = origin.y - height / 2 - stage.clientTop
    const toX = slotRect.left - stageRect.left - stage.clientLeft
    const toY = slotRect.top - stageRect.top - stage.clientTop
    const midX = fromX + (toX - fromX) * 0.62
    const midY = fromY + (toY - fromY) * 0.46 - 22

    flightCard.style.width = `${width}px`
    flightCard.style.height = `${height}px`

    flightAnimRef.current?.cancel()
    flightAnimRef.current = flightCard.animate(
      [
        { opacity: 0, transform: `translate3d(${fromX}px, ${fromY}px, 0) rotate(-24deg) scale(0.76)` },
        { opacity: 1, offset: 0.12 },
        { transform: `translate3d(${midX}px, ${midY}px, 0) rotate(-8deg) scale(0.9)`, offset: 0.55 },
        { opacity: 1, transform: `translate3d(${toX}px, ${toY}px, 0) rotate(0deg) scale(1)` },
      ],
      { duration: 380, easing: 'cubic-bezier(0.22, 0.68, 0.3, 1)', fill: 'backwards' },
    )
  }, [phase, steps])

  useEffect(() => {
    const handleChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])

  useEffect(() => {
    const announced = announcedRef.current
    if (announced.tableId !== table.id || announced.round !== round) {
      announcedRef.current = {
        tableId: table.id,
        round,
        playerCards: playerCards.length,
        bankerCards: bankerCards.length,
        resultRound: phase === 'result' && lastRound && voiceEnabled ? round : 0,
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
      if (phase === 'result' && lastRound && voiceEnabled) {
        const { hand } = lastRound
        const result =
          hand.winner === 'tie'
            ? `Hòa, nhà con ${hand.playerTotal} điểm, nhà cái ${hand.bankerTotal} điểm.`
            : `${hand.winner === 'player' ? 'Nhà con' : 'Nhà cái'} thắng, ${hand.playerTotal} điểm so với ${hand.bankerTotal} điểm.`
        speakVietnamese(result, onToast)
      }
      return
    }

    if (voiceEnabled && phase === 'dealing') {
      if (playerCards.length > announced.playerCards) {
        const card = playerCards[playerCards.length - 1]
        speakVietnamese(`Nhà con, ${VOICE_RANK[card.rank]} ${SUIT_NAME[card.suit]}.`, onToast)
      } else if (bankerCards.length > announced.bankerCards) {
        const card = bankerCards[bankerCards.length - 1]
        speakVietnamese(`Nhà cái, ${VOICE_RANK[card.rank]} ${SUIT_NAME[card.suit]}.`, onToast)
      }
    }

    if (voiceEnabled && phase === 'result' && lastRound && announced.resultRound !== lastRound.round) {
      const { hand } = lastRound
      const result =
        hand.winner === 'tie'
          ? `Hòa, nhà con ${hand.playerTotal} điểm, nhà cái ${hand.bankerTotal} điểm.`
          : `${hand.winner === 'player' ? 'Nhà con' : 'Nhà cái'} thắng, ${hand.playerTotal} điểm so với ${hand.bankerTotal} điểm.`
      speakVietnamese(result, onToast)
      announced.resultRound = lastRound.round
    }

    announced.playerCards = playerCards.length
    announced.bankerCards = bankerCards.length
    announced.tableId = table.id
    announced.round = round
  }, [bankerCards, lastRound, onToast, phase, playerCards, round, table.id, voiceEnabled])

  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [])

  function toggleVoice() {
    if (voiceEnabled) {
      window.speechSynthesis.cancel()
      setVoiceEnabled(false)
      return
    }
    if (!('speechSynthesis' in window)) {
      onToast('Trình duyệt này không hỗ trợ giọng đọc tự động.', 'danger')
      return
    }
    setVoiceEnabled(true)
    speakVietnamese('Đã bật giọng đọc tiếng Việt.', onToast)
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      return
    }
    const node = stageRef.current
    if (!node) return
    node.requestFullscreen().catch(() => onToast('Trình duyệt không cho phép bật chế độ toàn màn hình.', 'danger'))
  }

  const winner = phase === 'result' && lastRound ? lastRound.hand.winner : null
  const playerResult = winner ? (winner === 'tie' ? 'tie' : winner === 'player' ? 'win' : 'lose') : undefined
  const bankerResult = winner ? (winner === 'tie' ? 'tie' : winner === 'banker' ? 'win' : 'lose') : undefined
  const net = lastRound ? lastRound.net : 0

  return (
    <section
      ref={stageRef}
      className="bc-stage"
      aria-label={`Sòng bài trực tiếp Baccarat ${table.roomCode}, bàn ${table.index} ${table.city}`}
      data-fullscreen={isFullscreen ? 'true' : undefined}
    >
      <div ref={footageRef} className="bc-stageFootage">
        <Image
          src="/images/dealer-stage.png"
          alt="Người chia bài đang xếp bài lên bàn Baccarat trong studio trực tiếp"
          fill
          priority
          sizes="(min-width: 1200px) 70vw, 100vw"
          className="bc-stageImage"
        />
      </div>
      <div className="bc-stageScrim" aria-hidden="true" />

      <div className="bc-stageTop">
        <TimerRing phase={phase} countdown={countdown} />
        <div className="bc-stageTools">
          <span className="bc-tool">
            <button
              type="button"
              className="bc-iconBtn bc-iconBtnPlain"
              aria-label="Ưu đãi thành viên"
              onClick={() => onToast('Ưu đãi thành viên: hoàn trả 1% tổng cược mỗi ngày (tiền ảo trong bản chơi thử).')}
            >
              <Gift size={16} aria-hidden="true" />
            </button>
          </span>
          <span className="bc-tool">
            <button
              type="button"
              className="bc-iconBtn bc-iconBtnPlain"
              aria-label="Luật chơi và tỷ lệ trả thưởng"
              onClick={onOpenRules}
            >
              <CircleHelp size={16} aria-hidden="true" />
            </button>
          </span>
          <span className="bc-tool">
            <button
              type="button"
              className="bc-iconBtn bc-iconBtnPlain"
              aria-label="Cài đặt bàn chơi"
              onClick={() => onToast('Bàn chơi đang dùng thiết lập mặc định: hiệu ứng chuyển động bật.')}
            >
              <Settings size={16} aria-hidden="true" />
            </button>
          </span>
          <span className="bc-tool">
            <button
              type="button"
              className="bc-iconBtn bc-iconBtnPlain"
              aria-label={voiceEnabled ? 'Tắt giọng đọc tiếng Việt' : 'Bật giọng đọc tiếng Việt'}
              aria-pressed={voiceEnabled}
              title={voiceEnabled ? 'Tắt giọng đọc tiếng Việt' : 'Bật giọng đọc tiếng Việt'}
              onClick={toggleVoice}
            >
              {voiceEnabled ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
            </button>
          </span>
          <span className="bc-tool">
            <button
              type="button"
              className="bc-iconBtn bc-iconBtnPlain"
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Xem toàn màn hình'}
              onClick={toggleFullscreen}
            >
              {isFullscreen ? <Minimize size={16} aria-hidden="true" /> : <Maximize size={16} aria-hidden="true" />}
            </button>
          </span>
        </div>
      </div>

      {phase === 'result' && lastRound ? (
        <div className="bc-resultBanner" data-winner={lastRound.hand.winner} aria-hidden="true">
          <span className="bc-resultTitle">{WINNER_TITLE[lastRound.hand.winner]}</span>
          <span className="bc-resultScore">
            {lastRound.hand.playerTotal} – {lastRound.hand.bankerTotal}
          </span>
          {lastRound.staked > 0 ? (
            <span className="bc-resultNet" data-tone={net >= 0 ? 'up' : 'down'}>
              {net >= 0 ? '+' : ''}
              {formatMoney(net)}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="bc-dealingArea">
        <HandSlot side="player" cards={playerCards} result={playerResult} />
        <HandSlot side="banker" cards={bankerCards} result={bankerResult} />
      </div>

      <span ref={flightCardRef} className="bc-flightCard" aria-hidden="true" />

      <div className="bc-stageFooter">
        <div>
          <p className="bc-roomTitle">
            Baccarat <span>{table.roomCode}</span>
          </p>
          <ul className="bc-roomMeta">
            <li>ID: {table.roomId}</li>
            <li>
              <Timer size={11} aria-hidden="true" /> Chia bài 0,65 giây/lá
            </li>
            <li>
              <Users size={11} aria-hidden="true" /> {table.viewers} đang xem
            </li>
          </ul>
        </div>
        <span className={cx('bc-stageHint')} data-phase={phase}>
          {phase === 'betting' ? 'Chọn chip và bấm vào cửa muốn cược' : 'Kết quả sẽ tự động chuyển ván sau ít giây'}
        </span>
      </div>
    </section>
  )
}
