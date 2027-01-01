/* eslint-disable react-hooks/set-state-in-effect -- hydrate saved wallet/bet/settings from localStorage after mount */

"use client";
import "./game.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { CountUp, Reel, formatCoins, formatMultiplier, type SpinSignal } from "@/components/lucky-cat/SlotReel";
import { BannerOverlay, MenuModal, type Banner } from "@/components/lucky-cat/SlotPanels";

import {
  buildWinMask, createSeededRandom, evaluateGrid, featureCost, generateGrid,
  FEATURE_TRIGGER_SCATTERS, FREE_SPINS_FOR_BUY, MAX_FREE_MULTIPLIER, REEL_COUNT,
  RETRIGGER_SCATTERS, RETRIGGER_SPINS, type Grid,
} from "@/lib/lucky-cat/slot-engine";
import { playSfx, setSfxMuted } from "@/lib/lucky-cat/slot-sound";

const BET_LEVELS = [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];

const START_BALANCE = 10000;
const TOP_UP = 5000;
const SAVE_KEY = "lucky-cat-slot-v1";
const AUTO_OPTIONS = [10, 25, 50];
const TIMING = { normal: { base: 720, gap: 130 }, turbo: { base: 300, gap: 45 } };
const MARQUEE_TEXT = "MÈO THẦN TÀI ✦ 243 WAYS ✦ 5X · 10X ✦ VÒNG QUAY MIỄN PHÍ ✦ CHÚC MAY MẮN ✦";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

interface FreeState { active: boolean; remaining: number; total: number; multiplier: number; totalWin: number; }
const IDLE_FREE: FreeState = { active: false, remaining: 0, total: 0, multiplier: 1, totalWin: 0 };


function makeInitialGrid(): Grid {
  const rng = createSeededRandom(20260628);
  for (let i = 0; i < 40; i += 1) {
    const grid = generateGrid(rng);
    let chests = 0;
    for (const col of grid) for (const c of col) if (c === "chest") chests += 1;
    if (chests < FEATURE_TRIGGER_SCATTERS) return grid;
  }

  return generateGrid(createSeededRandom(7));
}
const INITIAL_GRID = makeInitialGrid();

export default function Home() {
  const [balance, setBalance] = useState(START_BALANCE);
  const balanceRef = useRef(START_BALANCE);
  const [betIndex, setBetIndex] = useState(2);
  const betIndexRef = useRef(2);
  const betRef = useRef(BET_LEVELS[2]);

  const [grid, setGrid] = useState<Grid>(INITIAL_GRID);
  const [spinSignal, setSpinSignal] = useState<SpinSignal | null>(null);
  const [winMask, setWinMask] = useState<Set<string>>(() => new Set());
  const [lastWin, setLastWin] = useState(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const [free, setFree] = useState<FreeState>(IDLE_FREE);
  const freeRef = useRef<FreeState>(IDLE_FREE);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [notice, setNotice] = useState("");
  const noticeRef = useRef<number | null>(null);
  const [turbo, setTurbo] = useState(false);

  const turboRef = useRef(false);
  const [muted, setMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoLeft, setAutoLeft] = useState(0);
  const autoLeftRef = useRef(0);
  const autoPickRef = useRef(0);
  const spinIdRef = useRef(0);
  const aliveRef = useRef(true);

  const spinRef = useRef<() => void>(() => {});
  const [loaded, setLoaded] = useState(false);
  const bet = BET_LEVELS[betIndex];
  const timings = turbo ? TIMING.turbo : TIMING.normal;
  const locked = busy || free.active;

  const applyFree = useCallback((next: FreeState) => { freeRef.current = next; setFree(next); }, []);

  const applyBalance = useCallback((next: number) => {
    const clean = Math.max(0, Math.round(next * 100) / 100);
    balanceRef.current = clean;
    setBalance(clean);
  }, []);
  const addCoins = useCallback((delta: number) => { applyBalance(balanceRef.current + delta); }, [applyBalance]);

  const applyAuto = useCallback((next: number) => { autoLeftRef.current = next; setAutoLeft(next); }, []);
  const showNotice = useCallback((text: string) => {
    setNotice(text);
    if (noticeRef.current !== null) window.clearTimeout(noticeRef.current);
    noticeRef.current = window.setTimeout(() => setNotice(""), 2200);
  }, []);


  const runSpinAnimation = useCallback(async (nextGrid: Grid) => {
    const t = turboRef.current ? TIMING.turbo : TIMING.normal;
    setWinMask(new Set());
    setGrid(nextGrid);
    spinIdRef.current += 1;
    setSpinSignal({ id: spinIdRef.current });
    playSfx("spin");
    await sleep(t.base + t.gap * (REEL_COUNT - 1) + 220);

  }, []);

  const runFeature = useCallback(async (initialSpins: number, betAmount: number) => {
    let remaining = initialSpins;
    let total = initialSpins;
    let mult = 1;
    let featureWin = 0;
    applyFree({ active: true, remaining, total, multiplier: mult, totalWin: 0 });
    await sleep(300);

    while (remaining > 0 && aliveRef.current) {
      applyFree({ active: true, remaining, total, multiplier: mult, totalWin: featureWin });
      const nextGrid = generateGrid(Math.random);
      await runSpinAnimation(nextGrid);
      if (!aliveRef.current) return;
      remaining -= 1;
      const result = evaluateGrid(nextGrid, betAmount, mult);

      setWinMask(buildWinMask(result.ways));
      setLastWin(result.totalWin);
      const big = result.totalWin >= betAmount * 15;
      if (result.totalWin > 0) {
        featureWin += result.totalWin;
        addCoins(result.totalWin);
        playSfx(big ? "bigwin" : "win");

        if (big) setBanner({ kind: "bigWin", title: "THẮNG LỚN!", sub: `Hệ số ×${formatMultiplier(mult)}`, value: result.totalWin });
      }
      if (result.baseWin > 0 && mult < MAX_FREE_MULTIPLIER) mult += 1;
      let extra = 0;
      if (result.scatterCount >= RETRIGGER_SCATTERS) {
        extra = RETRIGGER_SPINS;
        remaining += extra;

        total += extra;
        playSfx("feature");
        setBanner({ kind: "retrigger", title: "THÊM LƯỢT QUAY!", spins: extra, sub: `${result.scatterCount} rương kho báu` });
      }
      applyFree({ active: true, remaining, total, multiplier: mult, totalWin: featureWin });
      await sleep(extra > 0 ? 1500 : big ? 1300 : 850);

      if (!aliveRef.current) return;
      setBanner(null);
      await sleep(160);
    }
    if (!aliveRef.current) return;
    await sleep(250);
    setWinMask(new Set());
    applyFree(IDLE_FREE);
    setBanner({ kind: "featureEnd", title: "KẾT THÚC VÒNG MIỄN PHÍ!", value: featureWin, sub: `${total} lượt quay miễn phí` });

    playSfx("feature");
    await sleep(1800);
    if (aliveRef.current) setBanner(null);
  }, [addCoins, applyFree, runSpinAnimation]);

  const handleSpin = useCallback(async () => {
    if (busyRef.current || freeRef.current.active || !aliveRef.current) return;
    const betAmount = betRef.current;

    if (balanceRef.current < betAmount) {
      showNotice("Số dư không đủ! Nhấn ＋ để nạp thêm xu.");
      playSfx("deny");
      applyAuto(0);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      let keepGoing = true;
      while (keepGoing && aliveRef.current) {

        if (autoLeftRef.current > 0) applyAuto(autoLeftRef.current - 1);
        if (balanceRef.current < betAmount) {
          showNotice("Hết xu rồi! Nhấn ＋ để nạp thêm.");
          playSfx("deny");
          applyAuto(0);
          break;
        }
        addCoins(-betAmount);
        const nextGrid = generateGrid(Math.random);

        await runSpinAnimation(nextGrid);
        if (!aliveRef.current) return;
        const result = evaluateGrid(nextGrid, betAmount, 1);
        setWinMask(buildWinMask(result.ways));
        setLastWin(result.totalWin);
        const big = result.totalWin >= betAmount * 20;
        if (result.totalWin > 0) {

          addCoins(result.totalWin);
          playSfx(big ? "bigwin" : "win");
          if (big) {
            setBanner({ kind: "bigWin", title: "THẮNG LỚN!", value: result.totalWin });
            await sleep(1400);
            if (!aliveRef.current) return;
            setBanner(null);
          } else {
            await sleep(turboRef.current ? 200 : 380);

          }
        }
        if (result.scatterCount >= FEATURE_TRIGGER_SCATTERS) {
          applyAuto(0);
          setBanner({ kind: "featureIntro", title: "VÒNG QUAY MIỄN PHÍ!", spins: result.spinsAwarded, sub: `${result.scatterCount} rương kho báu xuất hiện` });
          playSfx("feature");
          await sleep(1600);
          if (!aliveRef.current) return;

          setBanner(null);
          await runFeature(result.spinsAwarded, betAmount);
          keepGoing = false;
        } else if (autoLeftRef.current > 0) {
          await sleep(turboRef.current ? 180 : 320);
        } else {
          keepGoing = false;
        }
      }
    } finally {
      if (aliveRef.current) {
        busyRef.current = false;

        setBusy(false);
      }
    }
  }, [addCoins, applyAuto, runFeature, runSpinAnimation, showNotice]);

  const handleBuyFeature = useCallback(async () => {
    if (busyRef.current || freeRef.current.active || !aliveRef.current) return;
    const betAmount = betRef.current;
    const cost = featureCost(betAmount);
    if (balanceRef.current < cost) {

      showNotice(`Cần ${formatCoins(cost)} xu để mua tính năng.`);
      playSfx("deny");
      return;
    }
    applyAuto(0);
    setMenuOpen(false);
    busyRef.current = true;
    setBusy(true);
    try {
      addCoins(-cost);
      playSfx("buy");

      setBanner({ kind: "bought", title: "ĐÃ MUA TÍNH NĂNG!", spins: FREE_SPINS_FOR_BUY, sub: `−${formatCoins(cost)} xu` });
      await sleep(1200);
      if (!aliveRef.current) return;
      setBanner(null);
      await runFeature(FREE_SPINS_FOR_BUY, betAmount);
    } finally {
      if (aliveRef.current) {

        busyRef.current = false;
        setBusy(false);
      }
    }
  }, [addCoins, applyAuto, runFeature, showNotice]);

  const changeBet = useCallback((dir: number) => {
    if (busyRef.current || freeRef.current.active) return;
    const prev = betIndexRef.current;
    const next = Math.min(BET_LEVELS.length - 1, Math.max(0, prev + dir));

    if (next === prev) { playSfx("deny"); return; }
    applyAuto(0);
    betIndexRef.current = next;
    betRef.current = BET_LEVELS[next];
    setBetIndex(next);
    playSfx("click");
  }, [applyAuto]);

  const cycleAuto = useCallback(() => {

    if (autoLeftRef.current > 0) {
      applyAuto(0);
      playSfx("click");
      return;
    }
    const next = AUTO_OPTIONS[autoPickRef.current % AUTO_OPTIONS.length];
    autoPickRef.current += 1;
    applyAuto(next);
    playSfx("click");
  }, [applyAuto]);

  const handleTopUp = useCallback(() => {
    addCoins(TOP_UP);
    playSfx("buy");
    showNotice(`Đã nạp thêm ${formatCoins(TOP_UP)} xu`);
  }, [addCoins, showNotice]);

  const toggleTurbo = useCallback(() => { playSfx("click"); setTurbo((v) => !v); }, []);
  const toggleMute = useCallback(() => { setMuted((v) => !v); }, []);

  const openMenu = useCallback(() => { playSfx("click"); setMenuOpen(true); }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => { betIndexRef.current = betIndex; betRef.current = BET_LEVELS[betIndex]; }, [betIndex]);
  useEffect(() => { turboRef.current = turbo; }, [turbo]);
  useEffect(() => { setSfxMuted(muted); }, [muted]);


  useEffect(() => {
    aliveRef.current = true;
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { balance?: number; betIndex?: number; turbo?: boolean; muted?: boolean };
        if (typeof saved.balance === "number" && Number.isFinite(saved.balance) && saved.balance >= 0) {

          balanceRef.current = saved.balance;
          setBalance(saved.balance);
        }
        if (typeof saved.betIndex === "number" && saved.betIndex >= 0 && saved.betIndex < BET_LEVELS.length) {
          betIndexRef.current = saved.betIndex;
          betRef.current = BET_LEVELS[saved.betIndex];
          setBetIndex(saved.betIndex);
        }

        if (typeof saved.turbo === "boolean") { turboRef.current = saved.turbo; setTurbo(saved.turbo); }
        if (typeof saved.muted === "boolean") setMuted(saved.muted);
      }
    } catch {
      // ignore broken save
    }
    setLoaded(true);
    return () => {
      aliveRef.current = false;
      if (noticeRef.current !== null) window.clearTimeout(noticeRef.current);

    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({ balance, betIndex, turbo, muted }));
    } catch {
      // storage unavailable
    }
  }, [loaded, balance, betIndex, turbo, muted]);

  useEffect(() => { spinRef.current = () => { void handleSpin(); }; }, [handleSpin]);

  useEffect(() => {
    if (!busy && !free.active && autoLeft > 0) spinRef.current();
  }, [busy, free.active, autoLeft]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);

  }, [menuOpen]);

  return (
    <main className="slot-page">
      <div className="stage" style={{ backgroundImage: 'url("/lucky/ref.png")' }}>
        <div className="plaque-marquee" aria-hidden="true">
          <div className="marquee-track">
            <span>{MARQUEE_TEXT}</span>
            <span>{MARQUEE_TEXT}</span>
          </div>
        </div>

        <div className="reel-area" aria-label="Khung quay">
          {Array.from({ length: REEL_COUNT }, (_, i) => (
            <Reel key={i} reelIndex={i} symbols={grid[i]} spin={spinSignal}
              duration={timings.base + i * timings.gap} winMask={winMask} />
          ))}
        </div>

        {free.active && (
          <div className="free-badge">
            <span className="free-badge-tag">MIỄN PHÍ</span>
            <b>{free.remaining}/{free.total}</b>
            <i>×{formatMultiplier(free.multiplier)}</i>
          </div>
        )}
        {notice && <div className="notice-pill">{notice}</div>}
        <BannerOverlay banner={banner} />

        <button type="button" className={`hit hit-spin${locked ? " is-disabled" : ""}`}
          onClick={() => { void handleSpin(); }} disabled={locked} aria-label="Quay (Spin)" />

        <button type="button" className={`hit hit-buy${locked ? " is-disabled" : ""}`}
          onClick={() => { void handleBuyFeature(); }} disabled={locked}
          title={`Mua tính năng: ${formatCoins(featureCost(bet))} xu`} aria-label="Mua tính năng" />

        <button type="button" className={`hit hit-auto${autoLeft > 0 ? " is-active" : ""}${locked ? " is-disabled" : ""}`}
          onClick={cycleAuto} aria-label="Tự động quay">
          {autoLeft > 0 && <span className="hit-tag">×{autoLeft}</span>}
        </button>

        <button type="button" className={`hit hit-turbo${turbo ? " is-active" : ""}`}
          onClick={toggleTurbo} aria-label="Chế độ nhanh">
          {turbo && <span className="hit-tag">ON</span>}
        </button>

        <div className="dock-info">
          <div className="dock-line">
            <span className="dl-label">SỐ DƯ</span>
            <b className="dl-val"><CountUp value={balance} /></b>
          </div>
          <div className="dock-line dock-bet">
            <span className="dl-label">CƯỢC</span>
            <button type="button" className="bet-nudge" onClick={() => changeBet(-1)}
              disabled={locked} aria-label="Giảm cược">−</button>
            <b className="dl-bet">{formatCoins(bet)}</b>
            <button type="button" className="bet-nudge" onClick={() => changeBet(1)}
              disabled={locked} aria-label="Tăng cược">＋</button>
          </div>
          <div className="dock-win">THẮNG: {lastWin > 0 ? `+${formatCoins(lastWin)} xu` : "—"}</div>
        </div>

        <button type="button" className="hit hit-plus1" onClick={handleTopUp} aria-label="Nạp thêm 5.000 xu" />
        <button type="button" className="hit hit-plus2" onClick={() => changeBet(1)}
          disabled={locked} aria-label="Tăng cược" />
        <button type="button" className="hit hit-menu" onClick={openMenu} aria-label="Menu & luật chơi" />
        <button type="button" className="menu-mini" onClick={openMenu} aria-label="Mở menu">☰</button>
      </div>

      <MenuModal open={menuOpen} muted={muted} onClose={closeMenu} onToggleMute={toggleMute}
        onTopUp={() => { handleTopUp(); setMenuOpen(false); }} />
    </main>
  );
}
