function starPoints(cx: number, cy: number, r: number, rotateDeg: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.382;
    const a = ((rotateDeg - 90 + i * 36) * Math.PI) / 180;
    pts.push(`${(cx + radius * Math.cos(a)).toFixed(1)},${(cy + radius * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

/** Flag of St. Kitts & Nevis. */
export function SknFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of St. Kitts and Nevis">
      <rect width="750" height="500" fill="#CE1126" />
      <polygon points="0,0 750,0 0,500" fill="#009E49" />
      <line x1="-20" y1="513" x2="770" y2="-13" stroke="#FCD116" strokeWidth="220" />
      <line x1="-20" y1="513" x2="770" y2="-13" stroke="#000" strokeWidth="150" />
      <polygon points={starPoints(232, 346, 54, -34)} fill="#fff" />
      <polygon points={starPoints(518, 154, 54, -34)} fill="#fff" />
    </svg>
  );
}

/** Flag of Latvia — carmine with a white horizontal band (2:1:2). */
export function LatviaFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of Latvia">
      <rect width="750" height="500" fill="#9E3039" />
      <rect y="200" width="750" height="100" fill="#fff" />
    </svg>
  );
}

/** Flag of São Tomé and Príncipe — green/yellow/green (1:1.5:1), red hoist triangle, two black stars. */
export function StpFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of São Tomé and Príncipe">
      <rect width="750" height="500" fill="#12AD2B" />
      <rect y="143" width="750" height="214" fill="#FFCE00" />
      <polygon points="0,0 250,250 0,500" fill="#D21034" />
      <polygon points={starPoints(410, 250, 72, 0)} fill="#000" />
      <polygon points={starPoints(600, 250, 72, 0)} fill="#000" />
    </svg>
  );
}

/** Flag of Vanuatu (simplified emblem) — red over green, black-edged yellow Y, black hoist triangle, yellow tusk. */
export function VanuatuFlag({ className }: { className?: string }) {
  const pall = "M0,0 L300,250 L0,500 M300,250 L750,250";
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of Vanuatu">
      <rect width="750" height="250" fill="#D21034" />
      <rect y="250" width="750" height="250" fill="#009543" />
      <path d={pall} fill="none" stroke="#000" strokeWidth="130" />
      <path d={pall} fill="none" stroke="#FDCE12" strokeWidth="64" />
      <polygon points="0,62 226,250 0,438" fill="#000" />
      <path d="M118,205 A48,48 0 1 0 128,262" fill="none" stroke="#FDCE12" strokeWidth="16" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Flag of Antigua and Barbuda — red field, inverted triangle of black, blue and
 * white bands with a rising yellow sun. Bands are drawn as trapezoids along the
 * triangle edges (x = 0.75y) so no clip path is needed.
 */
export function AntiguaFlag({ className }: { className?: string }) {
  const band = (y1: number, y2: number) =>
    `${0.75 * y1},${y1} ${750 - 0.75 * y1},${y1} ${750 - 0.75 * y2},${y2} ${0.75 * y2},${y2}`;
  const sun: string[] = [];
  for (let i = 0; i < 32; i++) {
    const r = i % 2 === 0 ? 100 : 58;
    const a = (i * Math.PI) / 16;
    sun.push(`${(375 + r * Math.cos(a)).toFixed(1)},${(210 - r * Math.sin(a)).toFixed(1)}`);
  }
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of Antigua and Barbuda">
      <rect width="750" height="500" fill="#CE1126" />
      <polygon points={band(0, 210)} fill="#000" />
      <polygon points={sun.join(" ")} fill="#FCD116" />
      <polygon points={band(210, 290)} fill="#0072C6" />
      <polygon points="217.5,290 532.5,290 375,500" fill="#fff" />
    </svg>
  );
}

/** Flag of Portugal (simplified emblem) — green hoist (2:3) and red field, yellow armillary sphere with the shield. */
export function PortugalFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of Portugal">
      <rect width="750" height="500" fill="#DA291C" />
      <rect width="300" height="500" fill="#046A38" />
      <circle cx="300" cy="250" r="105" fill="none" stroke="#FFE900" strokeWidth="22" />
      <ellipse cx="300" cy="250" rx="105" ry="38" fill="none" stroke="#FFE900" strokeWidth="14" />
      <path d="M248,195 h104 v70 a52,52 0 0 1 -104,0 z" fill="#fff" stroke="#DA291C" strokeWidth="10" />
      <path d="M268,213 h64 v48 a32,32 0 0 1 -64,0 z" fill="#002D72" />
    </svg>
  );
}

/** Flag of Spain (without coat of arms) — red, yellow, red (1:2:1). */
export function SpainFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of Spain">
      <rect width="750" height="500" fill="#AA151B" />
      <rect y="125" width="750" height="250" fill="#F1BF00" />
    </svg>
  );
}

/** Flag of Greece — nine blue and white stripes with a white cross on a blue canton. */
export function GreeceFlag({ className }: { className?: string }) {
  const stripe = 500 / 9;
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of Greece">
      <rect width="750" height="500" fill="#0D5EAF" />
      {[1, 3, 5, 7].map((i) => (
        <rect key={i} y={i * stripe} width="750" height={stripe} fill="#fff" />
      ))}
      <rect width={stripe * 5} height={stripe * 5} fill="#0D5EAF" />
      <rect x={stripe * 2} width={stripe} height={stripe * 5} fill="#fff" />
      <rect y={stripe * 2} width={stripe * 5} height={stripe} fill="#fff" />
    </svg>
  );
}

/** Flag of Türkiye — red field with a white crescent and star. */
export function TurkiyeFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of Türkiye">
      <rect width="750" height="500" fill="#E30A17" />
      <circle cx="270" cy="250" r="125" fill="#fff" />
      <circle cx="301" cy="250" r="100" fill="#E30A17" />
      <polygon points={starPoints(415, 250, 62.5, -90)} fill="#fff" />
    </svg>
  );
}

/** Flag of the United Kingdom (Union Flag, simplified diagonals) at the tile's 3:2 ratio. */
export function UkFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 40" className={className} role="img" aria-label="Flag of the United Kingdom">
      <rect width="60" height="40" fill="#012169" />
      <clipPath id="uk-flag-clip">
        <rect width="60" height="40" />
      </clipPath>
      <g clipPath="url(#uk-flag-clip)">
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="8" />
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="3" />
        <path d="M30,0 V40 M0,20 H60" stroke="#fff" strokeWidth="12" />
        <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" strokeWidth="7" />
      </g>
    </svg>
  );
}

/** Points of an n-pointed star centred on (cx, cy). */
function polyStar(cx: number, cy: number, outer: number, inner: number, n: number) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / n - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}

/** Flag of Australia — Union Jack canton, Commonwealth Star and the Southern Cross. */
export function AustraliaFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" className={className} role="img" aria-label="Flag of Australia">
      <rect width="120" height="60" fill="#012169" />
      <clipPath id="au-flag-canton">
        <rect width="60" height="30" />
      </clipPath>
      <g clipPath="url(#au-flag-canton)">
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="2" />
        <path d="M30,0 V30 M0,15 H60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6" />
      </g>
      <g fill="#fff">
        <polygon points={polyStar(30, 45, 9, 4.2, 7)} />
        <polygon points={polyStar(90, 50, 3.4, 1.5, 7)} />
        <polygon points={polyStar(90, 10, 3.4, 1.5, 7)} />
        <polygon points={polyStar(77.5, 26, 3.4, 1.5, 7)} />
        <polygon points={polyStar(101.5, 23, 3.4, 1.5, 7)} />
        <polygon points={polyStar(96, 34, 2, 0.9, 5)} />
      </g>
    </svg>
  );
}

/** Flag of Malta (simplified George Cross) — white and red halves, grey cross edged in red in the canton. */
export function MaltaFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of Malta">
      <rect width="750" height="500" fill="#fff" />
      <rect x="375" width="375" height="500" fill="#CF142B" />
      <g transform="translate(95 95)" stroke="#CF142B" strokeWidth="5" fill="#A7A9AC">
        <path d="M26,0 h28 v26 h26 v28 h-26 v26 h-28 v-26 h-26 v-28 h26 z" />
      </g>
    </svg>
  );
}

/** Flag of the United States (simplified canton without stars). */
export function UsaFlag({ className }: { className?: string }) {
  const stripe = 500 / 13;
  return (
    <svg viewBox="0 0 750 500" className={className} role="img" aria-label="Flag of the United States">
      <rect width="750" height="500" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={i * stripe} width="750" height={stripe} fill="#B22234" />
      ))}
      <rect width="300" height={stripe * 7} fill="#3C3B6E" />
      {Array.from({ length: 20 }, (_, k) => (
        <circle key={k} cx={30 + (k % 5) * 60} cy={27 + Math.floor(k / 5) * 60} r="9" fill="#fff" />
      ))}
    </svg>
  );
}

/** Placeholder tile for countries without a flag asset yet. */
export function CountryMonogram({ code, className }: { code: string; className?: string }) {
  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-brand to-brand-night font-display text-lg font-bold tracking-wider text-white/90 ${className ?? ""}`}
    >
      {code}
    </div>
  );
}

/** Flag of Canada — red, white, red (1:2:1) with the red maple leaf. */
export function CanadaFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 9600 4800" className={className} role="img" aria-label="Flag of Canada">
      <rect width="9600" height="4800" fill="#D52B1E" />
      <rect x="2400" width="4800" height="4800" fill="#fff" />
      <path
        fill="#D52B1E"
        d="m4890 4430-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z"
      />
    </svg>
  );
}

export function UaeFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 6" className={className} role="img" aria-label="Flag of the United Arab Emirates">
      <rect width="12" height="2" fill="#00732F" />
      <rect y="2" width="12" height="2" fill="#fff" />
      <rect y="4" width="12" height="2" fill="#000" />
      <rect width="3" height="6" fill="#FF0000" />
    </svg>
  );
}
