'use client'

import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  BET_LEVELS,
  JACKPOT_SEED,
  PAYLINES,
  REELS,
  ROWS,
  SCATTER_PAYS,
  START_BALANCE,
  SYM,
  SYMBOLS,
  evaluate,
  formatPoints,
  randomSymbol,
  spinGrid,
  type Grid,
  type SpinResult,
  type SymbolId,
} from './slot-logic'

const FILLER = 30
const BASE_MS = 1700
const STAGGER_MS = 380
const BAL_KEY = 'qh-balance-v1'
const JP_KEY = 'qh-jackpot-v1'

/* ───────────── synthesized sound (no mp3 files) ───────────── */
function useSound() {
  const ctxRef = useRef<AudioContext | null>(null)
  const [muted, setMuted] = useState(false)
  const mutedRef = useRef(false)
  const updateMuted = useCallback((value: boolean) => {
    mutedRef.current = value
    setMuted(value)
  }, [])

  const ctx = () => {
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctxRef.current = new AC()
    }
    if (ctxRef.current.state === 'suspended') void ctxRef.current.resume()
    return ctxRef.current
  }

  const tone = useCallback((freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.15, delay = 0, slideTo?: number) => {
    if (mutedRef.current) return
    const c = ctx()
    const t = c.currentTime + delay
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + dur + 0.02)
  }, [])

  return {
    muted,
    setMuted: updateMuted,
    spin: () => tone(180, 0.25, 'sawtooth', 0.05, 0, 520),
    stop: (i: number) => tone(110 + i * 12, 0.12, 'square', 0.08),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.09)),
    bigWin: () => {
      ;[523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, i * 0.11))
      ;[1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.5, 'sine', 0.1, 0.8 + i * 0.12))
    },
    coin: () => tone(1800 + Math.random() * 600, 0.08, 'sine', 0.06),
    click: () => tone(700, 0.05, 'square', 0.04),
  }
}

/* ───────────── reel ───────────── */
interface Strip {
  items: SymbolId[]
  spinning: boolean
  duration: number
  id: number
}

function Reel({ strip, reel, winCells }: { strip: Strip; reel: number; winCells: Set<string> }) {
  // items[0] is a hidden pad above the window so the landing bounce never shows an empty gap
  const n = strip.items.length
  const cell = 100 / n
  const start = `translateY(${-(n - ROWS) * cell}%)`
  const end = `translateY(${-cell}%)`
  const [pos, setPos] = useState<'start' | 'end'>('end')
  const [bounce, setBounce] = useState(0)

  useLayoutEffect(() => {
    if (!strip.spinning) return
    let secondFrame = 0
    const firstFrame = requestAnimationFrame(() => {
      setPos('start')
      secondFrame = requestAnimationFrame(() => setPos('end'))
    })
    return () => {
      cancelAnimationFrame(firstFrame)
      if (secondFrame) cancelAnimationFrame(secondFrame)
    }
  }, [strip.id, strip.spinning])

  return (
    <div className="qh-reel">
      <div
        className="qh-strip"
        data-moving={strip.spinning && pos === 'end' ? 'true' : undefined}
        onTransitionEnd={(e) => e.target === e.currentTarget && strip.spinning && setBounce((b) => b + 1)}
        style={{
          height: `${(n / ROWS) * 100}%`,
          transform: pos === 'start' ? start : end,
          transition: pos === 'start' || !strip.spinning ? 'none' : `transform ${strip.duration}ms cubic-bezier(0.3, 0.05, 0.12, 1)`,
        }}
      >
        <div key={bounce} className="qh-stripInner" data-bounce={bounce > 0 ? 'true' : undefined} style={{ ['--qh-cell' as string]: `${cell}%` }}>
          {strip.items.map((s, i) => {
            const row = i - 1
            const visible = row >= 0 && row < ROWS
            const win = visible && winCells.has(`${reel}-${row}`)
            return (
              <div key={i} className="qh-cell" data-win={win ? 'true' : undefined} style={{ height: `${cell}%` }}>
                <div className="qh-cellInner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={SYM[s].img} alt={visible ? SYM[s].label : ''} draggable={false} />
                  {visible ? <span className="qh-label">{SYM[s].label}</span> : null}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* ───────────── main game ───────────── */
export function SlotGame() {
  const sound = useSound()
  const [grid, setGrid] = useState<Grid>(() =>
    Array.from({ length: REELS }, (_, r) => ['firecracker', 'cat', 'envelope', 'ingot', 'seven'].slice(r % 2, r % 2 + 3) as SymbolId[]),
  )
  const [strips, setStrips] = useState<Strip[]>(() => grid.map((col, i) => ({ items: [randomSymbol(() => 0.9), ...col], spinning: false, duration: 0, id: i })))
  const [balance, setBalance] = useState(START_BALANCE)
  const [jackpot, setJackpot] = useState(JACKPOT_SEED)
  const [storageReady, setStorageReady] = useState(false)
  const [betIdx, setBetIdx] = useState(2)
  const [spinning, setSpinning] = useState(false)
  const [auto, setAuto] = useState(false)
  const [result, setResult] = useState<SpinResult | null>(null)
  const [lastWin, setLastWin] = useState(0)
  const [status, setStatus] = useState('Chúc bạn may mắn! Bấm QUAY để bắt đầu')
  const [overlay, setOverlay] = useState<{ kind: 'jackpot' | 'big' | 'free' | 'freeEnd'; amount: number; preview?: boolean } | null>(null)
  const [freeLeft, setFreeLeft] = useState(0)
  const [freeTotal, setFreeTotal] = useState(0)
  const [freeWon, setFreeWon] = useState(0)
  const [coins, setCoins] = useState<{ id: number; left: number; dur: number; delay: number; src: string; size: number }[]>([])
  const [showPays, setShowPays] = useState(false)
  const [lineIdx, setLineIdx] = useState(0)
  const spinId = useRef(100)
  const jackpotRef = useRef(jackpot)
  useEffect(() => {
    jackpotRef.current = jackpot
  }, [jackpot])

  const bet = BET_LEVELS[betIdx]

  // load persisted virtual balance + jackpot
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const b = Number(localStorage.getItem(BAL_KEY))
      if (Number.isFinite(b) && b > 0) setBalance(b)
      const j = Number(localStorage.getItem(JP_KEY))
      setJackpot(Number.isFinite(j) && j >= JACKPOT_SEED ? j : JACKPOT_SEED + Math.floor(Math.random() * 9_000_000))
      setStorageReady(true)
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  useEffect(() => {
    if (storageReady) localStorage.setItem(BAL_KEY, String(balance))
  }, [balance, storageReady])
  useEffect(() => {
    if (storageReady) localStorage.setItem(JP_KEY, String(jackpot))
  }, [jackpot, storageReady])

  // preload effect images so the coin rain shows instantly
  useEffect(() => {
    ;['/slots/coin.webp', '/slots/ingot-cut.webp', '/slots/chest-cut.webp'].forEach((src) => {
      const img = new Image()
      img.src = src
    })
  }, [])

  // jackpot ticks up like a live progressive pool
  useEffect(() => {
    const t = setInterval(() => setJackpot((j) => j + 1_000 + Math.floor(Math.random() * 25_000)), 1200)
    return () => clearInterval(t)
  }, [])

  // cycle through winning lines
  useEffect(() => {
    if (!result || result.lines.length < 2) return
    const t = setInterval(() => setLineIdx((i) => (i + 1) % result.lines.length), 1100)
    return () => clearInterval(t)
  }, [result])

  const rainCoins = useCallback(
    (count: number) => {
      const base = Date.now()
      const list = Array.from({ length: count }, (_, i) => ({
        id: base + i,
        left: Math.random() * 100,
        dur: 1.8 + Math.random() * 2.2,
        delay: Math.random() * 1.6,
        src: Math.random() < 0.8 ? '/slots/coin.webp' : '/slots/ingot-cut.webp',
        size: 28 + Math.round(Math.random() * 26),
      }))
      setCoins((c) => [...c, ...list])
      list.forEach((c, i) => i % 6 === 0 && setTimeout(sound.coin, c.delay * 1000 + 300))
      setTimeout(() => setCoins((c) => c.filter((x) => x.id < base || x.id >= base + count)), 4500)
    },
    [sound],
  )

  const spin = useCallback(() => {
    if (spinning) return
    const isFree = freeLeft > 0
    if (!isFree && balance < bet) {
      setStatus('Không đủ điểm ảo. Bấm “Nạp lại điểm thử” để chơi tiếp.')
      setAuto(false)
      return
    }
    const next = spinGrid()
    setSpinning(true)
    setResult(null)
    setLastWin(0)
    setLineIdx(0)
    if (isFree) {
      setFreeLeft(freeLeft - 1)
      setStatus(`Vòng miễn phí ${freeTotal - freeLeft + 1}/${freeTotal} · thắng ×2`)
    } else {
      setStatus('Đang quay…')
      setBalance((b) => b - bet)
      setJackpot((j) => j + Math.round(bet * 0.01))
    }
    sound.spin()

    const id = ++spinId.current
    const pads = next.map(() => randomSymbol())
    setStrips(
      next.map((col, reel) => {
        const filler = Array.from({ length: FILLER + reel * 5 }, () => randomSymbol())
        // strip order: final 3 on top, then filler, then the currently visible 3 at the bottom (seamless start)
        return { items: [pads[reel], ...col, ...filler, ...grid[reel]], spinning: true, duration: BASE_MS + reel * STAGGER_MS, id: id * 10 + reel }
      }),
    )

    for (let r = 0; r < REELS; r++) setTimeout(() => sound.stop(r), BASE_MS + r * STAGGER_MS - 30)

    const doneAt = BASE_MS + (REELS - 1) * STAGGER_MS + 380
    setTimeout(() => {
      setGrid(next)
      setStrips(next.map((col, reel) => ({ items: [pads[reel], ...col], spinning: false, duration: 0, id: id * 10 + reel })))
      const raw = evaluate(next, bet)
      const mult = isFree ? 2 : 1
      const res = { ...raw, total: raw.total * mult, lines: raw.lines.map((l) => ({ ...l, amount: l.amount * mult })) }
      setResult(res)
      setSpinning(false)
      const freeTrigger = res.scatterCount >= 3 && !res.jackpot
      const freeEnded = isFree && freeLeft - 1 === 0 && !freeTrigger
      const accumulatedFreeWon = freeWon + res.total
      if (isFree) setFreeWon(accumulatedFreeWon)

      if (res.jackpot) {
        const won = jackpotRef.current
        setJackpot(JACKPOT_SEED)
        setBalance((b) => b + won)
        setLastWin(won)
        setOverlay({ kind: 'jackpot', amount: won })
        setStatus(`NỔ HŨ! +${formatPoints(won)} điểm ảo`)
        sound.bigWin()
        rainCoins(90)
        setAuto(false)
        return
      }
      if (res.total > 0) {
        setBalance((b) => b + res.total)
        setLastWin(res.total)
        const parts: string[] = []
        if (res.lines.length) parts.push(`${res.lines.length} dòng thắng`)
        if (res.scatterWin) parts.push(`${res.scatterCount} rương vàng`)
        setStatus(`${isFree ? '×2 ' : ''}Thắng ${formatPoints(res.total)} điểm (${parts.join(' + ')})`)
        if (freeTrigger || freeEnded) {
          sound.win()
        } else if (res.total >= bet * 15) {
          setOverlay({ kind: 'big', amount: res.total })
          sound.bigWin()
          rainCoins(45)
        } else {
          sound.win()
          if (res.total >= bet * 4) rainCoins(14)
        }
      } else {
        setStatus(isFree ? `Vòng miễn phí: còn ${freeLeft - 1} lượt` : 'Chưa trúng, thử lại nhé!')
      }

      if (freeTrigger) {
        if (!isFree) setFreeWon(0)
        setFreeLeft((f) => f + 10)
        setFreeTotal((t) => (isFree ? t + 10 : 10))
        setOverlay({ kind: 'free', amount: 10 })
        sound.bigWin()
        rainCoins(30)
      } else if (freeEnded) {
        const won = accumulatedFreeWon
        setOverlay({ kind: 'freeEnd', amount: won })
        sound.bigWin()
        if (won > 0) rainCoins(50)
      }
    }, doneAt)
  }, [spinning, balance, bet, grid, sound, rainCoins, freeLeft, freeTotal, freeWon])

  const spinRef = useRef(spin)
  useEffect(() => {
    spinRef.current = spin
  }, [spin])

  // auto spin loop
  useEffect(() => {
    if ((!auto && freeLeft === 0) || spinning || overlay) return
    // spinRef always holds the latest spin(); keeping spin out of the deps stops re-renders
    // (jackpot ticker, win-line cycling) from cancelling the pending auto/free spin
    const t = setTimeout(() => spinRef.current(), result && result.total > 0 ? 1300 : 650)
    return () => clearTimeout(t)
  }, [auto, spinning, overlay, result, freeLeft])

  const activeLine = result && result.lines.length ? result.lines[lineIdx % result.lines.length] : null

  return (
    <div className="qh-page">
      <header className="qh-top">
        <Link href="/" className="qh-back">
          ‹ Trang chủ
        </Link>
        <span className="qh-demo">Chơi thử · điểm ảo</span>
        <button type="button" className="qh-iconBtn" onClick={() => sound.setMuted(!sound.muted)} aria-label={sound.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}>
          {sound.muted ? '🔇' : '🔊'}
        </button>
      </header>

      <div className="qh-jackpotBanner">
        <div className="qh-jackpotTitle">🏆 HŨ THẦN TÀI TÍCH LŨY 🏆</div>
        <div className="qh-jackpotAmount">{formatPoints(jackpot)}</div>
      </div>

      <div className="qh-machine" data-free={freeLeft > 0 || freeTotal > 0 ? 'true' : undefined}>
        {freeTotal > 0 ? (
          <div className="qh-freeBar">
            🎁 VÒNG QUAY MIỄN PHÍ · còn {freeLeft}/{freeTotal} · THẮNG ×2 · đã thắng {formatPoints(freeWon)}
          </div>
        ) : null}
        <div className="qh-inner">
          <div className="qh-reels">
            {strips.map((s, i) => (
              <Reel key={i} reel={i} strip={s} winCells={result && !spinning ? result.cells : new Set()} />
            ))}
            {activeLine && !spinning ? (
              <svg className="qh-lines" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true">
                <polyline
                  key={activeLine.line + '-' + lineIdx}
                  points={PAYLINES[activeLine.line].map((row, reel) => `${reel * 100 + 50},${row * 100 + 50}`).join(' ')}
                />
              </svg>
            ) : null}
          </div>
          <div className="qh-status" aria-live="polite">
            {status}
            {activeLine && !spinning ? (
              <span className="qh-lineInfo">
                {' '}
                · Dòng {activeLine.line + 1}: {activeLine.count}× {SYM[activeLine.symbol].label} +{formatPoints(activeLine.amount)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="qh-controls">
          <div className="qh-stat">
            <span className="qh-statLabel">Số dư</span>
            <span className="qh-statValue">{formatPoints(balance)}</span>
          </div>
          <div className="qh-stat">
            <span className="qh-statLabel">Thắng</span>
            <span className="qh-statValue qh-win">{formatPoints(lastWin)}</span>
          </div>
          <div className="qh-bet">
            <button type="button" className="qh-btnSmall" disabled={spinning || freeLeft > 0 || betIdx === 0} onClick={() => (sound.click(), setBetIdx((i) => Math.max(0, i - 1)))}>
              −
            </button>
            <div className="qh-stat qh-statBet">
              <span className="qh-statLabel">Cược · 20 dòng</span>
              <span className="qh-statValue">{formatPoints(bet)}</span>
            </div>
            <button
              type="button"
              className="qh-btnSmall"
              disabled={spinning || freeLeft > 0 || betIdx === BET_LEVELS.length - 1}
              onClick={() => (sound.click(), setBetIdx((i) => Math.min(BET_LEVELS.length - 1, i + 1)))}
            >
              +
            </button>
          </div>
          <div className="qh-actions">
            <button type="button" className="qh-btnAuto" data-active={auto ? 'true' : undefined} onClick={() => (sound.click(), setAuto((a) => !a))}>
              {auto ? 'DỪNG' : 'TỰ ĐỘNG'}
            </button>
            <button type="button" className="qh-btnSpin" disabled={spinning || freeLeft > 0} onClick={spin}>
              {spinning ? '…' : freeLeft > 0 ? `FREE ${freeLeft}` : 'QUAY'}
            </button>
          </div>
        </div>

        <div className="qh-footer">
          <button type="button" className="qh-btnGhost" onClick={() => setShowPays(true)}>
            Bảng thưởng
          </button>
          <button
            type="button"
            className="qh-btnGhost"
            onClick={() => {
              setOverlay({ kind: 'jackpot', amount: jackpot, preview: true })
              sound.bigWin()
              rainCoins(70)
            }}
          >
            ✨ Xem thử hiệu ứng Nổ Hũ
          </button>
          <button
            type="button"
            className="qh-btnGhost"
            disabled={spinning || freeLeft > 0}
            onClick={() => {
              setFreeWon(0)
              setFreeLeft(10)
              setFreeTotal(10)
              setOverlay({ kind: 'free', amount: 10 })
              sound.bigWin()
            }}
          >
            🎁 Thử 10 vòng miễn phí
          </button>
          {balance < bet ? (
            <button type="button" className="qh-btnGhost" onClick={() => (setBalance(START_BALANCE), setStatus('Đã nạp lại 20.000.000 điểm ảo để chơi thử.'))}>
              Nạp lại điểm thử
            </button>
          ) : null}
        </div>
      </div>

      <p className="qh-note">Trò chơi giải trí dùng điểm ảo: không nạp, không rút, không quy đổi thành tiền.</p>

      {overlay ? (
        <div className="qh-overlay" role="dialog" aria-label={overlay.kind === 'jackpot' ? 'Nổ hũ' : overlay.kind === 'free' ? 'Vòng miễn phí' : 'Thắng lớn'}>
          <div className="qh-sunburst" aria-hidden="true" />
          <div className="qh-megaBadge">
            {overlay.kind !== 'big' ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="qh-megaChest" src="/slots/chest-cut.webp" alt="" />
            ) : null}
            <div className="qh-megaTitle">
              {overlay.kind === 'jackpot'
                ? 'NỔ HŨ!'
                : overlay.kind === 'free'
                  ? `${overlay.amount} VÒNG MIỄN PHÍ!`
                  : overlay.kind === 'freeEnd'
                    ? 'TỔNG THẮNG'
                    : 'THẮNG LỚN!'}
            </div>
            <div className="qh-megaPrize">
              {overlay.kind === 'free' ? 'Mọi tiền thắng ×2' : `+${formatPoints(overlay.amount)}`}
            </div>
            {overlay.kind === 'freeEnd' ? <div className="qh-megaNote">Kết thúc vòng quay miễn phí</div> : null}
            {overlay.preview ? <div className="qh-megaNote">(Xem thử, không cộng điểm)</div> : null}
          </div>
          <button
            type="button"
            className="qh-btnCollect"
            onClick={() => {
              if (overlay.kind === 'freeEnd') {
                setFreeWon(0)
                setFreeTotal(0)
              }
              setOverlay(null)
            }}
          >
            {overlay.preview ? 'ĐÓNG' : overlay.kind === 'free' ? 'BẮT ĐẦU' : 'NHẬN THƯỞNG'}
          </button>
        </div>
      ) : null}

      {coins.map((c) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={c.id}
          className="qh-coin"
          src={c.src}
          alt=""
          aria-hidden="true"
          style={{ left: `${c.left}%`, width: c.size, height: c.size, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}
        />
      ))}

      {showPays ? (
        <div className="qh-overlay qh-paysOverlay" role="dialog" aria-label="Bảng thưởng" onClick={() => setShowPays(false)}>
          <div className="qh-pays" onClick={(e) => e.stopPropagation()}>
            <h2>Bảng thưởng</h2>
            <p className="qh-paysHint">Thưởng tính theo cược mỗi dòng (tổng cược ÷ 20), trúng từ cuộn trái sang.</p>
            <ul>
              {SYMBOLS.map((s) => (
                <li key={s.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.img} alt="" />
                  <div>
                    <b>{s.label}</b>
                    {s.id === 'thantai' ? <small>Thay thế mọi biểu tượng (trừ Rương)</small> : null}
                    {s.id === 'chest' ? (
                      <small>
                        Ở bất kỳ đâu: 3 rương ×{SCATTER_PAYS[3]} tổng cược + 10 vòng miễn phí (thắng ×2), 4 rương ×{SCATTER_PAYS[4]} + 10 vòng, 5 rương = NỔ HŨ
                      </small>
                    ) : (
                      <small>
                        3: ×{s.pays[0]} · 4: ×{s.pays[1]} · 5: ×{s.pays[2]}
                      </small>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" className="qh-btnCollect" onClick={() => setShowPays(false)}>
              ĐÓNG
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
