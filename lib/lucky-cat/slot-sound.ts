export type SfxKind = "click" | "spin" | "reel" | "win" | "bigwin" | "feature" | "buy" | "deny";
let ctx: AudioContext | null = null;
let muted = false;
export function setSfxMuted(value: boolean) { muted = value; }
function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(c: AudioContext, freq: number, start: number, dur: number, type: OscillatorType, gain: number, endFreq?: number) {
  const osc = c.createOscillator(); const g = c.createGain(); const t0 = c.currentTime + start;
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination); osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export function playSfx(kind: SfxKind) {
  if (muted) return;
  const c = getCtx(); if (!c) return;
  switch (kind) {
    case "click": tone(c, 520, 0, 0.08, "triangle", 0.12, 660); break;
    case "spin": tone(c, 180, 0, 0.25, "sawtooth", 0.07, 420); tone(c, 90, 0, 0.3, "square", 0.045, 60); break;
    case "reel": tone(c, 220, 0, 0.06, "triangle", 0.08, 140); break;
    case "win": [523, 659, 784, 1047].forEach((f, i) => tone(c, f, i * 0.09, 0.22, "triangle", 0.15)); break;
    case "bigwin": [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(c, f, i * 0.1, 0.34, "sawtooth", 0.1)); break;
    case "feature": [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, f, i * 0.08, 0.3, "triangle", 0.13)); break;
    case "buy": tone(c, 660, 0, 0.12, "triangle", 0.14, 990); tone(c, 990, 0.1, 0.2, "triangle", 0.11); break;
    case "deny": tone(c, 160, 0, 0.18, "square", 0.09, 110); break;
  }
}
