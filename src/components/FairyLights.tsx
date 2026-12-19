// A string of fairy lights along the top edge. Pure SVG + CSS, no JS.

const WIDTH = 1600;
const SWAGS = 8; // dips in the wire
const TOP = 8;
const DIP = 46;
const PER_SWAG = 3; // bulbs per dip

interface Bulb {
  x: number;
  y: number;
  angle: number;
  color: string;
  delay: number;
}

// Point and slope on a quadratic curve from (x0,TOP) via (cx,TOP+2*DIP) to (x1,TOP).
function onSwag(x0: number, x1: number, t: number) {
  const cx = (x0 + x1) / 2;
  const cy = TOP + DIP * 2;
  const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
  const y = (1 - t) ** 2 * TOP + 2 * (1 - t) * t * cy + t ** 2 * TOP;
  const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
  const dy = 2 * (1 - t) * (cy - TOP) + 2 * t * (TOP - cy);
  // Rounded so server and browser render identical markup.
  const r = (n: number) => Math.round(n * 100) / 100;
  return { x: r(x), y: r(y), angle: r((Math.atan2(dy, dx) * 180) / Math.PI) };
}

const step = WIDTH / SWAGS;
let wire = `M0 ${TOP}`;
const bulbs: Bulb[] = [];
for (let i = 0; i < SWAGS; i++) {
  const x0 = i * step;
  const x1 = x0 + step;
  wire += ` Q${x0 + step / 2} ${TOP + DIP * 2} ${x1} ${TOP}`;
  for (let j = 1; j <= PER_SWAG; j++) {
    const p = onSwag(x0, x1, j / (PER_SWAG + 1));
    const n = bulbs.length;
    bulbs.push({
      ...p,
      color: n % 2 === 0 ? "#F8AD1E" : "#B11E31", // fairy / grotto-red
      delay: ((n * 7) % 11) * 0.3,
    });
  }
}

export function FairyLights({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 130`}
      preserveAspectRatio="xMidYMin meet"
      className={`block w-full ${className}`}
      aria-hidden="true"
    >
      <path d={wire} fill="none" stroke="#3d4a3f" strokeOpacity="0.55" strokeWidth="2.5" />
      {bulbs.map((b, i) => (
        // Hang each bulb straight down from the wire, tilted a little with it.
        <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${Math.round(b.angle * 35) / 100})`}>
          <rect x="-4.5" y="-2" width="9" height="9" rx="2" fill="#3d4a3f" fillOpacity="0.7" />
          <g className="bulb" style={{ animationDelay: `${b.delay}s` }}>
            <circle cx="0" cy="20" r="20" fill={b.color} opacity="0.16" />
            <ellipse cx="0" cy="19" rx="8.5" ry="12.5" fill={b.color} />
            <ellipse cx="-2.6" cy="14.5" rx="2.4" ry="4" fill="#fff" opacity="0.55" />
          </g>
        </g>
      ))}
    </svg>
  );
}
