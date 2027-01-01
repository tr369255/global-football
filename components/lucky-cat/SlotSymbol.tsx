"use client";
import { useId, type ReactNode } from "react";
import type { SymbolId } from "@/lib/lucky-cat/slot-engine";
export const SYMBOL_NAMES: Record<SymbolId, string> = {
  J: "J", Q: "Q", K: "K", A: "A", banana: "Chuối", bag: "Túi tiền", mango: "Xoài",
  durian: "Sầu riêng", peach: "Đào 5X", jar: "Hũ vàng 10X", bowl: "Thỏi vàng 10X",
  wild: "WILD", chest: "Rương kho báu",
};

function Sparkle({ x, y, r, fill = "#fff8c4" }: { x: number; y: number; r: number; fill?: string }) {
  const d = `M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`;
  return <path d={d} fill={fill} />;
}

type Letter = "A" | "K" | "Q" | "J";
const LETTER_PALETTE: Record<Letter, { light: string; mid: string; dark: string; deep: string }> = {
  A: { light: "#ffb1a3", mid: "#ff3b2f", dark: "#c81414", deep: "#7a0b0b" },
  K: { light: "#a8d8ff", mid: "#2f7bf6", dark: "#1745b8", deep: "#0b2566" },
  Q: { light: "#b5f5c4", mid: "#22c55e", dark: "#15803d", deep: "#073b1c" },
  J: { light: "#e3b8ff", mid: "#a855f7", dark: "#6b21a8", deep: "#34105e" },
};

function LetterArt({ ch, uid }: { ch: Letter; uid: string }) {
  const p = LETTER_PALETTE[ch];
  const gold = `url(#${uid}-gold)`, face = `url(#${uid}-face)`, gloss = `url(#${uid}-gloss)`;
  const glyph = (key: string, fill: string, stroke: string, sw: number, dx = 0, dy = 0, opacity = 1) => (
    <text key={key} x={50 + dx} y={75 + dy} textAnchor="middle" fontSize={60} fontWeight={900}
      fontFamily="'Segoe UI Black','Arial Black',Arial,sans-serif" fill={fill} stroke={stroke}
      strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" opacity={opacity}>{ch}</text>
  );

  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffbe0"/><stop offset=".3" stopColor="#ffe27a"/>
          <stop offset=".55" stopColor="#ffbe2e"/><stop offset=".8" stopColor="#e0900c"/><stop offset="1" stopColor="#a05a06"/>
        </linearGradient>
        <linearGradient id={`${uid}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.light}/><stop offset=".45" stopColor={p.mid}/>
          <stop offset=".8" stopColor={p.dark}/><stop offset="1" stopColor={p.deep}/>
        </linearGradient>

        <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".85"/><stop offset=".45" stopColor="#ffffff" stopOpacity=".28"/>
          <stop offset="1" stopColor="#ffffff" stopOpacity="0"/>
        </linearGradient>
      </defs>
      {[4, 3, 2, 1].map((d) => glyph(`e${d}`, d > 2 ? p.deep : p.dark, d > 2 ? p.deep : p.dark, 26, d * 0.55, d * 1.05))}
      {glyph("gold", gold, gold, 26)}
      {glyph("bevel", "none", "#7a3b04", 13, 0, 0, 0.75)}
      {glyph("rim", face, p.deep, 9.5)}
      {glyph("face", face, "none", 0)}
      {glyph("gloss", gloss, "none", 0)}
      <Sparkle x={82} y={18} r={6} /><Sparkle x={90} y={30} r={3} />
    </svg>
  );
}

function WildArt({ uid }: { uid: string }) {
  const gold = `url(#${uid}-gold)`, face = `url(#${uid}-face)`, gloss = `url(#${uid}-gloss)`;
  const glyph = (key: string, fill: string, stroke: string, sw: number, dx = 0, dy = 0) => (
    <text key={key} x={50 + dx} y={59 + dy} textAnchor="middle" fontSize={25} fontWeight={900}
      fontFamily="'Segoe UI Black','Arial Black',Arial,sans-serif" fill={fill} stroke={stroke}
      strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" letterSpacing={-0.6}>WILD</text>
  );
  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffbe0"/><stop offset=".35" stopColor="#ffe27a"/>
          <stop offset=".7" stopColor="#f59e0b"/><stop offset="1" stopColor="#92400e"/>
        </linearGradient>

        <linearGradient id={`${uid}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9a8a"/><stop offset=".45" stopColor="#ff3b2f"/>
          <stop offset=".82" stopColor="#c81414"/><stop offset="1" stopColor="#7a0b0b"/>
        </linearGradient>
        <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".8"/><stop offset=".5" stopColor="#ffffff" stopOpacity="0"/>
        </linearGradient>
      </defs>
      <g transform="rotate(-5 50 52)">
        {[2, 1].map((d) => glyph(`e${d}`, "#7a0b0b", "#7a0b0b", 13, d * 0.5, d * 0.9))}
        {glyph("gold", gold, gold, 13)}
        {glyph("face", face, "#7a0f0f", 5.5)}
        {glyph("gloss", gloss, "none", 0)}
      </g>
      <Sparkle x={86} y={24} r={6} /><Sparkle x={14} y={76} r={4} />
    </svg>
  );
}

function BagArt({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bag`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8b4fe"/><stop offset=".45" stopColor="#8b3df0"/><stop offset="1" stopColor="#3b0f7a"/>
        </linearGradient>
        <radialGradient id={`${uid}-coin`} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff9c4"/><stop offset=".55" stopColor="#ffd23e"/><stop offset="1" stopColor="#b45309"/>
        </radialGradient>
      </defs>

      <path d="M36 30 C30 38 20 52 20 68 C20 84 34 94 50 94 C66 94 80 84 80 68 C80 52 70 38 64 30 Z"
        fill={`url(#${uid}-bag)`} stroke="#3b0f7a" strokeWidth="3"/>
      <path d="M34 28 Q50 18 66 28 L68 38 Q50 32 32 38 Z" fill="#7e22ce" stroke="#3b0f7a" strokeWidth="2.5"/>
      <rect x="37" y="30" width="26" height="7" rx="3.5" fill="#facc15" stroke="#92400e" strokeWidth="2"/>
      <path d="M64 34 Q74 30 78 38" fill="none" stroke="#fde047" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="50" cy="64" r="17" fill={`url(#${uid}-coin)`} stroke="#a16207" strokeWidth="2.5"/>
      <circle cx="50" cy="64" r="12" fill="none" stroke="#fef08a" strokeWidth="1.5"/>
      <text x="50" y="71" textAnchor="middle" fontSize="18" fontWeight="900" fill="#92400e" fontFamily="Arial Black, Arial, sans-serif">¥</text>
      <path d="M30 56 Q32 46 42 42" fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round"/>
      <Sparkle x={80} y={24} r={5} /><Sparkle x={22} y={86} r={4} />
    </svg>
  );
}

function BananaArt({ uid }: { uid: string }) {
  const banana = (rot: number, dx: number, dy: number, key: string) => (
    <g key={key} transform={`translate(${dx} ${dy}) rotate(${rot} 50 55)`}>
      <path d="M28 38 C28 62 40 80 62 82 C74 83 82 76 84 66 C74 72 62 70 52 60 C44 52 42 42 42 32 Z"
        fill={`url(#${uid}-ban)`} stroke="#92400e" strokeWidth="3.2" strokeLinejoin="round"/>
      <path d="M36 44 C38 60 46 70 58 74" fill="none" stroke="#fef9c3" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round"/>
    </g>
  );
  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-ban`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff9a8"/><stop offset=".5" stopColor="#fde047"/><stop offset="1" stopColor="#ca8a04"/>
        </linearGradient>
      </defs>
      {banana(-26, 8, 2, "a")}{banana(-2, 0, 0, "b")}{banana(22, -6, -2, "c")}
      <path d="M44 26 L58 20" stroke="#854d0e" strokeWidth="5" strokeLinecap="round"/>
      <path d="M50 14 L58 12 L57 22 Z" fill="#65a30d" stroke="#3f6212" strokeWidth="2.2" strokeLinejoin="round"/>
    </svg>
  );
}

function DurianArt({ uid }: { uid: string }) {
  const spikes = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const cx = 50, cy = 52, rx = 31, ry = 33;
    const a1 = a - 0.14, a2 = a + 0.14;
    const x1 = cx + Math.cos(a1) * (rx - 4), y1 = cy + Math.sin(a1) * (ry - 4);
    const x2 = cx + Math.cos(a2) * (rx - 4), y2 = cy + Math.sin(a2) * (ry - 4);
    const xt = cx + Math.cos(a) * (rx + 10), yt = cy + Math.sin(a) * (ry + 10);
    return <path key={i} d={`M${x1} ${y1} L${xt} ${yt} L${x2} ${y2} Z`} fill="#a3e635" stroke="#3f6212" strokeWidth="2.2" strokeLinejoin="round" />;
  });

  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-dur`} cx=".38" cy=".32" r=".85">
          <stop offset="0" stopColor="#f0fdf4"/><stop offset=".45" stopColor="#bef264"/><stop offset="1" stopColor="#3f6212"/>
        </radialGradient>
      </defs>
      {spikes}
      <ellipse cx="50" cy="52" rx="32" ry="34" fill={`url(#${uid}-dur)`} stroke="#365314" strokeWidth="3"/>
      <ellipse cx="50" cy="52" rx="22" ry="26" fill="#fff7d6" stroke="#ca8a04" strokeWidth="3"/>
      <path d="M38 44 C42 38 50 36 54 40 C56 48 52 56 47 62 C40 60 36 52 38 44 Z" fill="#fb7185" stroke="#be123c" strokeWidth="2"/>
      <path d="M56 42 C62 40 66 46 64 54 C63 62 58 68 53 68 C58 60 60 52 56 42 Z" fill="#fda4af" stroke="#be123c" strokeWidth="2"/>
      <ellipse cx="55" cy="45" rx="3" ry="5" fill="#fecdd3" opacity=".8"/>
    </svg>
  );
}

function MangoArt({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-mango`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fecdd3"/><stop offset=".3" stopColor="#fb923c"/>
          <stop offset=".6" stopColor="#fb7185"/><stop offset=".82" stopColor="#facc15"/><stop offset="1" stopColor="#65a30d"/>
        </linearGradient>
      </defs>
      <path d="M30 32 C46 18 74 22 86 44 C96 64 82 90 56 92 C34 94 14 78 14 56 C14 46 21 38 30 32 Z"
        fill={`url(#${uid}-mango)`} stroke="#9a3412" strokeWidth="3"/>
      <path d="M34 38 Q48 26 66 30" fill="none" stroke="#ffffff" strokeOpacity=".65" strokeWidth="5" strokeLinecap="round"/>
      <path d="M66 28 C70 14 84 12 90 18 C84 26 78 32 66 34 Z" fill="#16a34a" stroke="#14532d" strokeWidth="2.5" strokeLinejoin="round"/>
      <path d="M68 30 Q78 22 86 20" fill="none" stroke="#86efac" strokeWidth="2" strokeLinecap="round"/>
      <Sparkle x={78} y={72} r={5} />
    </svg>
  );
}

function Peach5X({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-peach`} cx=".38" cy=".3" r=".85">
          <stop offset="0" stopColor="#fff1c4"/><stop offset=".45" stopColor="#ffb347"/><stop offset=".8" stopColor="#ff5e7e"/><stop offset="1" stopColor="#c81e5b"/>
        </radialGradient>
        <linearGradient id={`${uid}-num`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3a0"/><stop offset=".45" stopColor="#ff3b2f"/><stop offset="1" stopColor="#a80f0f"/>
        </linearGradient>
      </defs>
      <path d="M50 26 C58 20 64 22 66 26 C78 28 86 42 86 56 C86 76 70 90 50 90 C30 90 14 76 14 56 C14 42 22 28 34 26 C38 22 44 20 50 26 Z"
        fill={`url(#${uid}-peach)`} stroke="#9d174d" strokeWidth="3"/>

      <path d="M50 28 C46 46 46 68 52 88" fill="none" stroke="#be123c" strokeWidth="2.5" strokeOpacity=".55"/>
      <path d="M24 62 C16 54 16 42 22 36 C30 38 36 46 36 54 Z" fill="#22c55e" stroke="#14532d" strokeWidth="2.5"/>
      <path d="M28 54 L22 40" stroke="#86efac" strokeWidth="2"/>
      <path d="M22 42 Q26 34 34 36" fill="none" stroke="#ffffff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round"/>
      <text x="50" y="80" textAnchor="middle" fontSize="27" fontWeight="900" fontFamily="Arial Black, Arial, sans-serif"
        fill={`url(#${uid}-num)`} stroke="#fde047" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">5X</text>
      <Sparkle x={80} y={22} r={5} />
    </svg>
  );
}

function Bowl10X({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe0"/><stop offset=".4" stopColor="#ffd54a"/><stop offset=".75" stopColor="#e0900c"/><stop offset="1" stopColor="#92400e"/>
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx=".5" cy=".4" r=".6">
          <stop offset="0" stopColor="#fff7ad" stopOpacity=".95"/><stop offset="1" stopColor="#fff7ad" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={`${uid}-num`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3a0"/><stop offset=".45" stopColor="#ff3b2f"/><stop offset="1" stopColor="#a80f0f"/>
        </linearGradient>
      </defs>

      <circle cx="50" cy="40" r="34" fill={`url(#${uid}-glow)`}/>
      <path d="M24 30 C26 18 40 12 50 12 C60 12 74 18 76 30 C68 36 60 38 50 38 C40 38 32 36 24 30 Z"
        fill={`url(#${uid}-gold)`} stroke="#7c2d12" strokeWidth="2.5"/>
      <ellipse cx="50" cy="30" rx="14" ry="5" fill="#fff7b2" opacity=".8"/>
      <path d="M14 50 Q14 64 26 72 Q50 86 74 72 Q86 64 86 50 Q50 60 14 50 Z"
        fill={`url(#${uid}-gold)`} stroke="#7c2d12" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M20 54 Q50 64 80 54" fill="none" stroke="#fff7b2" strokeWidth="2.5" opacity=".8"/>
      <text x="50" y="88" textAnchor="middle" fontSize="25" fontWeight="900" fontFamily="Arial Black, Arial, sans-serif"
        fill={`url(#${uid}-num)`} stroke="#fde047" strokeWidth="6" paintOrder="stroke" strokeLinejoin="round">10X</text>
      <Sparkle x={82} y={22} r={5}/><Sparkle x={18} y={34} r={4}/>
    </svg>
  );
}

function Jar10X({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe0"/><stop offset=".38" stopColor="#ffd54a"/><stop offset=".72" stopColor="#d98a0b"/><stop offset="1" stopColor="#7c2d12"/>
        </linearGradient>
        <linearGradient id={`${uid}-num`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3a0"/><stop offset=".45" stopColor="#ff3b2f"/><stop offset="1" stopColor="#a80f0f"/>
        </linearGradient>
      </defs>
      <path d="M34 26 C30 14 40 10 50 10 C60 10 70 14 66 26 Z" fill={`url(#${uid}-gold)`} stroke="#7c2d12" strokeWidth="2.5"/>
      <rect x="30" y="25" width="40" height="9" rx="4.5" fill={`url(#${uid}-gold)`} stroke="#7c2d12" strokeWidth="2.5"/>
      <path d="M30 42 C18 52 16 78 30 88 C40 94 60 94 70 88 C84 78 82 52 70 42 Z"
        fill={`url(#${uid}-gold)`} stroke="#7c2d12" strokeWidth="3"/>

      <path d="M24 60 Q50 68 76 60" fill="none" stroke="#fff7b2" strokeWidth="3" opacity=".75"/>
      <path d="M28 48 Q30 40 38 36" fill="none" stroke="#ffffff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round"/>
      <text x="50" y="82" textAnchor="middle" fontSize="24" fontWeight="900" fontFamily="Arial Black, Arial, sans-serif"
        fill={`url(#${uid}-num)`} stroke="#fde047" strokeWidth="6" paintOrder="stroke" strokeLinejoin="round">10X</text>
      <Sparkle x={84} y={26} r={5}/>
    </svg>
  );
}

function ChestArt({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 100" className="symbol-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b45309"/><stop offset=".5" stopColor="#7c2d12"/><stop offset="1" stopColor="#431407"/>
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe0"/><stop offset=".5" stopColor="#ffd24a"/><stop offset="1" stopColor="#b45309"/>
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff59d"/><stop offset=".6" stopColor="#fbbf24" stopOpacity=".75"/><stop offset="1" stopColor="#fbbf24" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="50" cy="38" r="34" fill={`url(#${uid}-glow)`}/>

      <path d="M18 46 C18 28 32 18 50 18 C68 18 82 28 82 46 Z" fill={`url(#${uid}-wood)`} stroke="#fbbf24" strokeWidth="3"/>
      <path d="M22 46 L78 46" stroke="#fde047" strokeWidth="4"/>
      <circle cx="34" cy="40" r="8" fill="#fde047" stroke="#b45309" strokeWidth="2"/>
      <circle cx="48" cy="34" r="9" fill="#fef08a" stroke="#b45309" strokeWidth="2"/>
      <circle cx="62" cy="38" r="8" fill="#fbbf24" stroke="#b45309" strokeWidth="2"/>
      <path d="M20 46 L80 46 L76 86 C75 90 71 92 66 92 L34 92 C29 92 25 90 24 86 Z" fill={`url(#${uid}-wood)`} stroke="#fbbf24" strokeWidth="3"/>
      <rect x="43" y="55" width="14" height="18" rx="3" fill={`url(#${uid}-gold)`} stroke="#78350f" strokeWidth="2"/>
      <circle cx="50" cy="62" r="3" fill="#451a03"/>
      <path d="M28 50 L28 88 M72 50 L72 88" stroke="#fbbf24" strokeWidth="4"/>
      <Sparkle x={82} y={20} r={5}/><Sparkle x={16} y={64} r={4}/>
    </svg>
  );
}

export default function SlotSymbol({ symbol, glow = false }: { symbol: SymbolId; glow?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  let art: ReactNode;
  switch (symbol) {
    case "A": case "K": case "Q": case "J": art = <LetterArt ch={symbol} uid={uid} />; break;
    case "wild": art = <WildArt uid={uid} />; break;
    case "bag": art = <BagArt uid={uid} />; break;
    case "banana": art = <BananaArt uid={uid} />; break;
    case "durian": art = <DurianArt uid={uid} />; break;
    case "mango": art = <MangoArt uid={uid} />; break;
    case "peach": art = <Peach5X uid={uid} />; break;
    case "bowl": art = <Bowl10X uid={uid} />; break;
    case "jar": art = <Jar10X uid={uid} />; break;
    default: art = <ChestArt uid={uid} />;
  }
  return <div className={`symbol-tile${glow ? " symbol-glow" : ""}`}>{art}</div>;
}
