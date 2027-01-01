"use client";
const PETALS = Array.from({ length: 22 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin((i + 1) * n) * 10000;
    return x - Math.floor(x);
  };
  return {
    left: r(12.9898) * 100,
    delay: -r(78.233) * 12,
    duration: 8 + r(43.758) * 8,
    size: 8 + r(93.989) * 10,
    drift: (r(27.3) - 0.5) * 90,
    rotate: r(11.1) * 360,
  };
});
export default function SlotBackground() {

  return (
    <div className="bg-wrap" aria-hidden="true">
      <svg viewBox="0 0 480 900" preserveAspectRatio="xMidYMid slice" className="bg-scene">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6ec6ff"/><stop offset=".35" stopColor="#ffd6e8"/>
            <stop offset=".65" stopColor="#ffc1b0"/><stop offset="1" stopColor="#f59e0b"/>
          </linearGradient>
          <radialGradient id="sun" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#fffbe6" stopOpacity=".95"/><stop offset="1" stopColor="#fffbe6" stopOpacity="0"/>
          </radialGradient>
          <linearGradient id="torii" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ef4444"/><stop offset="1" stopColor="#991b1b"/>
          </linearGradient>
        </defs>
        <rect width="480" height="900" fill="url(#sky)"/>
        <circle cx="350" cy="150" r="150" fill="url(#sun)"/>

        <g opacity=".75" fill="#ffffff">
          <ellipse cx="110" cy="120" rx="70" ry="24"/><ellipse cx="160" cy="105" rx="55" ry="22"/>
          <ellipse cx="420" cy="240" rx="80" ry="24"/><ellipse cx="370" cy="226" rx="50" ry="20"/>
        </g>
        <g fill="#f472b6" opacity=".9">
          <circle cx="26" cy="60" r="42"/><circle cx="78" cy="34" r="36"/><circle cx="110" cy="86" r="30"/>
          <circle cx="450" cy="130" r="40"/><circle cx="414" cy="84" r="30"/><circle cx="462" cy="64" r="34"/>
        </g>
        <g fill="#fce7f3">
          <circle cx="36" cy="48" r="16"/><circle cx="86" cy="26" r="14"/><circle cx="446" cy="118" r="15"/>
          <circle cx="420" cy="74" r="12"/><circle cx="118" cy="78" r="10"/>
        </g>

        <g>
          <rect x="96" y="230" width="22" height="310" fill="url(#torii)"/>
          <rect x="362" y="230" width="22" height="310" fill="url(#torii)"/>
          <path d="M50 214 Q240 178 430 214 L430 246 Q240 212 50 246 Z" fill="url(#torii)"/>
          <rect x="86" y="292" width="308" height="26" rx="6" fill="#dc2626"/>
          <rect x="120" y="360" width="240" height="20" rx="5" fill="#b91c1c"/>
        </g>
        <g opacity=".5" fill="#fef3c7">
          <ellipse cx="240" cy="520" rx="260" ry="50"/>
          <ellipse cx="240" cy="860" rx="360" ry="90"/>
        </g>
        <g opacity=".8">
          <rect x="420" y="250" width="4" height="60" stroke="#78350f" strokeWidth="3"/>
          <rect x="402" y="296" width="40" height="52" rx="6" fill="#f97316" stroke="#7c2d12" strokeWidth="3"/>
          <rect x="410" y="304" width="24" height="36" rx="4" fill="#fef08a"/>
        </g>
      </svg>

      <div className="petal-layer">
        {PETALS.map((p, i) => (
          <span
            key={i}
            className="petal"
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 0.72,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              ["--drift" as string]: `${p.drift}px`,
              ["--spin" as string]: `${p.rotate}deg`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
