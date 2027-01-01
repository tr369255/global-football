function Mascot() {
  return (
    <svg viewBox="0 0 260 230" className="mascot-svg" aria-hidden="true">
      <defs>
        <linearGradient id="mFur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3a8"/><stop offset=".5" stopColor="#ffd044"/><stop offset="1" stopColor="#d98a0b"/>
        </linearGradient>
        <radialGradient id="mHead" cx=".4" cy=".28" r=".85">
          <stop offset="0" stopColor="#fff4b0"/><stop offset=".55" stopColor="#ffd34a"/><stop offset="1" stopColor="#d98a0b"/>
        </radialGradient>
        <radialGradient id="mBell" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff9c4"/><stop offset=".5" stopColor="#fbbf24"/><stop offset="1" stopColor="#b45309"/>
        </radialGradient>
        <linearGradient id="mCollar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b91c1c"/><stop offset=".5" stopColor="#f87171"/><stop offset="1" stopColor="#b91c1c"/>
        </linearGradient>
      </defs>

      <g>
        <ellipse cx="66" cy="108" rx="38" ry="24" transform="rotate(-58 66 108)" fill="url(#mFur)" stroke="#9a4a05" strokeWidth="3.5"/>
        <ellipse cx="55" cy="74" rx="22" ry="34" transform="rotate(-10 55 74)" fill="url(#mFur)" stroke="#9a4a05" strokeWidth="3.5"/>
        <ellipse cx="64" cy="96" rx="15" ry="9" transform="rotate(-58 64 96)" fill="#ffe889" opacity=".7"/>
        <circle cx="62" cy="42" r="27" fill="url(#mHead)" stroke="#9a4a05" strokeWidth="3.5"/>
        <path d="M50 34 Q54 28 58 32 M60 31 Q64 25 68 30 M70 35 Q74 30 78 34" fill="none" stroke="#9a4a05" strokeWidth="2.2" strokeLinecap="round"/>
        <path d="M42 47 Q46 55 56 57" fill="none" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round"/>
      </g>
      <path d="M86 146 C78 168 76 200 80 230 L180 230 C184 200 182 168 174 146 C154 128 106 128 86 146 Z" fill="url(#mFur)" stroke="#9a4a05" strokeWidth="3.5"/>

      <ellipse cx="109" cy="168" rx="25" ry="17" fill="#ffe27a" stroke="#c97a06" strokeWidth="2.5"/>
      <ellipse cx="151" cy="168" rx="25" ry="17" fill="#ffe27a" stroke="#c97a06" strokeWidth="2.5"/>
      <path d="M96 161 Q108 154 122 161 M138 161 Q152 154 164 161" fill="none" stroke="#fff6c9" strokeWidth="3" strokeLinecap="round" opacity=".8"/>
      {[192, 208, 224].map((y) => (
        <g key={y}>
          <rect x="104" y={y} width="19" height="13" rx="5" fill="#ffe27a" stroke="#c97a06" strokeWidth="2"/>
          <rect x="137" y={y} width="19" height="13" rx="5" fill="#ffe27a" stroke="#c97a06" strokeWidth="2"/>
        </g>
      ))}
      <ellipse cx="192" cy="160" rx="34" ry="26" fill="url(#mFur)" stroke="#9a4a05" strokeWidth="3.5"/>
      <ellipse cx="212" cy="192" rx="22" ry="34" transform="rotate(-28 212 192)" fill="url(#mFur)" stroke="#9a4a05" strokeWidth="3.5"/>
      <circle cx="226" cy="216" r="21" fill="url(#mHead)" stroke="#9a4a05" strokeWidth="3.5"/>
      <path d="M216 210 Q220 205 225 208 M227 207 Q232 203 236 207" fill="none" stroke="#9a4a05" strokeWidth="2" strokeLinecap="round"/>

      <path d="M90 138 Q130 156 170 138 L173 150 Q130 170 87 150 Z" fill="url(#mCollar)" stroke="#7f1d1d" strokeWidth="2.5"/>
      <circle cx="130" cy="158" r="15" fill="url(#mBell)" stroke="#92400e" strokeWidth="2.5"/>
      <path d="M130 164 L130 171 M120 165 Q130 173 140 165" fill="none" stroke="#92400e" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="126" cy="153" r="4" fill="#fef3c7" opacity=".65"/>
      <path d="M82 46 L72 8 L108 30 Z" fill="url(#mFur)" stroke="#9a4a05" strokeWidth="3.5" strokeLinejoin="round"/>
      <path d="M86 40 L80 18 L101 32 Z" fill="#fda4af"/>
      <path d="M178 46 L188 8 L152 30 Z" fill="url(#mFur)" stroke="#9a4a05" strokeWidth="3.5" strokeLinejoin="round"/>
      <path d="M174 40 L180 18 L159 32 Z" fill="#fda4af"/>
      <ellipse cx="130" cy="72" rx="56" ry="45" fill="url(#mHead)" stroke="#9a4a05" strokeWidth="3.5"/>
      <path d="M118 34 Q120 46 117 54 M130 32 Q130 46 130 56 M142 34 Q140 46 143 54" fill="none" stroke="#e07b0a" strokeWidth="5" strokeLinecap="round" opacity=".85"/>

      <path d="M96 48 Q106 42 118 46 M142 46 Q154 42 164 48" fill="none" stroke="#b45309" strokeWidth="3" strokeLinecap="round"/>
      <ellipse cx="108" cy="66" rx="13" ry="16" fill="#1c1206"/>
      <ellipse cx="152" cy="66" rx="13" ry="16" fill="#1c1206"/>
      <circle cx="104" cy="60" r="4.5" fill="#ffffff"/><circle cx="148" cy="60" r="4.5" fill="#ffffff"/>
      <circle cx="112" cy="72" r="2.2" fill="#fde68a"/><circle cx="156" cy="72" r="2.2" fill="#fde68a"/>
      <ellipse cx="119" cy="88" rx="16" ry="12" fill="#fff4c9"/>
      <ellipse cx="141" cy="88" rx="16" ry="12" fill="#fff4c9"/>
      <path d="M124 82 Q130 79 136 82 Q133 87 130 87 Q127 87 124 82 Z" fill="#fb7185" stroke="#be123c" strokeWidth="1.5"/>
      <path d="M130 87 L130 93 M130 93 Q124 99 117 94 M130 93 Q136 99 143 94" fill="none" stroke="#7c2d12" strokeWidth="2.4" strokeLinecap="round"/>
      <path d="M124 95 Q130 104 136 95 Z" fill="#fb7185"/>

      <path d="M96 84 L66 78 M96 90 L64 92 M164 84 L194 78 M164 90 L196 92" fill="none" stroke="#fff8dc" strokeWidth="2.2" strokeLinecap="round"/>
      <ellipse cx="92" cy="86" rx="9" ry="6" fill="#fb7185" opacity=".35"/>
      <ellipse cx="168" cy="86" rx="9" ry="6" fill="#fb7185" opacity=".35"/>
      <g fill="#fff8c4">
        <path d="M24 46 L27 54 L35 57 L27 60 L24 68 L21 60 L13 57 L21 54 Z"/>
        <path d="M238 32 L240 38 L246 40 L240 42 L238 48 L236 42 L230 40 L236 38 Z"/>
        <path d="M218 74 L220 78 L224 80 L220 82 L218 86 L216 82 L212 80 L216 78 Z"/>
        <circle cx="44" cy="86" r="3" fill="#fde68a"/>
      </g>
    </svg>
  );
}
export default function SlotScene({ multiplier = 1 }: { multiplier?: number }) {
  return (
    <div className="scene-wrap" aria-hidden="true">
      <div className="scene-glow" />
      <Mascot />
      {multiplier > 1 && <div className="scene-mult" key={multiplier}>×{multiplier}</div>}
      <span className="scene-spark s1" /><span className="scene-spark s2" /><span className="scene-spark s3" />
    </div>
  );
}
