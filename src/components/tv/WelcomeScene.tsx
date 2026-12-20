import { FairyLights } from "@/components/FairyLights";
import { SafeImage } from "@/components/SafeImage";
import { signLines } from "@/lib/names";
import { FitText } from "./FitText";

// Scene A: the welcome sign. Sizes are in cqw (% of the 16:9 stage width).

const VB_W = 1000;
const VB_H = 520;
const r = (n: number) => Math.round(n * 10) / 10; // identical markup on server and browser

// Snow cap: follows the board's rounded top, with a wavy lower edge and drips.
const SNOW_CAP = (() => {
  const drips: Record<number, number> = { 4: 22, 11: 16, 19: 26, 26: 14 };
  const pts: [number, number][] = [];
  const steps = 31;
  for (let i = 0; i <= steps; i++) {
    const x = 976 - (i * 952) / steps;
    // Thin along the top; a little deeper over the rounded corners.
    const edge = Math.max(0, 1 - Math.min(x - 14, 986 - x) / 70);
    const y = 66 + Math.sin(i * 1.7) * 4 + (drips[i] ?? 0) + edge * 26;
    pts.push([r(x), r(y)]);
  }
  let d = "M16 96 C14 58 42 36 84 36 L916 36 C958 36 986 58 984 96 L" + pts[0].join(" ");
  // Smooth curve: each point is a control point, ending at the midpoint to the next.
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    d += ` Q${x} ${y} ${r((x + nx) / 2)} ${r((y + ny) / 2)}`;
  }
  return `${d} L${pts[pts.length - 1].join(" ")} L16 96 Z`;
})();

// Sparkle burst from the sign: fixed directions so markup is deterministic.
const SPARKLES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 2) * 0.17;
  const dist = i % 3 === 0 ? 34 : i % 3 === 1 ? 27 : 21;
  return {
    dx: `${r(Math.cos(angle) * dist)}cqw`,
    dy: `${r(Math.sin(angle) * dist * 0.55)}cqw`,
    size: `${i % 3 === 0 ? 1.5 : 1}cqw`,
    delay: `${((i * 7) % 6) * 60}ms`,
    color: i % 2 ? "#FFFFFF" : "#F8AD1E",
  };
});

export function WelcomeScene({ names, arrival }: { names: string[]; arrival: number }) {
  const lines = signLines(names);

  return (
    <div className="absolute inset-0">
      <SafeImage src="/img/tv-village.webp" priority className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-x-0 bottom-0 h-[34%] bg-linear-to-t from-white/85 to-white/0" />

      <FairyLights className="absolute inset-x-0 top-0" />

      {/* The sign: 74% of the screen width, centred. */}
      <div className="absolute" style={{ left: "13cqw", top: "9.6cqw", width: "74cqw", aspectRatio: `${VB_W} / ${VB_H}` }}>
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <defs>
            <pattern id="sign-wood" patternUnits="userSpaceOnUse" width="1000" height="334">
              <image href="/img/sign-wood.webp" width="1000" height="334" preserveAspectRatio="xMidYMid slice" />
            </pattern>
            <linearGradient id="sign-tint" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ff8a96" stopOpacity="0.28" />
              <stop offset="0.55" stopColor="#c8283a" stopOpacity="0.08" />
              <stop offset="1" stopColor="#5e0c16" stopOpacity="0.34" />
            </linearGradient>
            <linearGradient id="hat-red" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e2394b" />
              <stop offset="1" stopColor="#9e1626" />
            </linearGradient>
            <filter id="sign-shadow" x="-10%" y="-10%" width="120%" height="130%">
              <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#3a0a10" floodOpacity="0.28" />
            </filter>
          </defs>

          <g filter="url(#sign-shadow)">
            {/* Base colour first, so the sign still looks right if the texture is missing. */}
            <rect x="20" y="50" width="960" height="450" rx="44" fill="#a81c2c" />
            <rect x="20" y="50" width="960" height="450" rx="44" fill="url(#sign-wood)" />
            <rect x="20" y="50" width="960" height="450" rx="44" fill="url(#sign-tint)" />
            <rect x="20" y="50" width="960" height="450" rx="44" fill="none" stroke="#6b0f1a" strokeWidth="10" />
          </g>
          <rect x="44" y="74" width="912" height="402" rx="28" fill="none" stroke="#ffe3c4" strokeOpacity="0.55" strokeWidth="3" />

          <path d={SNOW_CAP} fill="#ffffff" />
          <path d={SNOW_CAP} fill="none" stroke="#dfe8f2" strokeWidth="3" />

          {/* Santa hat on the top-left corner. */}
          <g transform="translate(70 70) rotate(-22) scale(0.66)">
            <path d="M-70 -4 C-52 -86 4 -150 104 -146 C70 -118 56 -64 66 -4 Z" fill="url(#hat-red)" />
            <path d="M-20 -60 C10 -110 50 -132 96 -140" fill="none" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="10" strokeLinecap="round" />
            <rect x="-86" y="-18" width="168" height="44" rx="22" fill="#ffffff" />
            <rect x="-86" y="-18" width="168" height="44" rx="22" fill="none" stroke="#dfe8f2" strokeWidth="3" />
            <circle cx="108" cy="-146" r="26" fill="#ffffff" />
            <circle cx="108" cy="-146" r="26" fill="none" stroke="#dfe8f2" strokeWidth="3" />
          </g>
        </svg>

        {/* Text sits inside the board, below the snow cap. */}
        <div className="absolute flex flex-col items-center" style={{ left: "7%", right: "7%", top: "20%", bottom: "9%" }}>
          <p
            className="font-ui font-bold uppercase text-[#ffd9de]"
            style={{ fontSize: "1.7cqw", letterSpacing: "0.34em", marginRight: "-0.34em" }}
          >
            Welcome to Santa&apos;s Grotto
          </p>
          <FitText
            key={arrival}
            measureKey={lines.join("|")}
            max={7.4}
            min={3.4}
            fitHeight
            className="sign-names mt-[0.6cqw] w-full flex-1 justify-center"
            innerClassName="text-center font-display font-semibold leading-[1.08] text-white"
          >
            {lines.map((line, i) => (
              <div key={i} style={{ textShadow: "0 0.06em 0.12em rgba(70, 8, 16, 0.45)" }}>
                {line}
              </div>
            ))}
          </FitText>
        </div>

        {/* "NICE ✓ LIST" stamp, top-right; pops in on each arrival. */}
        <div key={`stamp-${arrival}`} className="stamp absolute" style={{ right: "-3.2cqw", top: "1.2cqw", width: "11cqw", height: "11cqw" }}>
          <div className="flex h-full w-full flex-col items-center justify-center rounded-full border-[0.4cqw] border-double border-grotto-red bg-[#fffbf2] text-grotto-red shadow-[0_0.4cqw_1cqw_rgba(60,8,16,0.25)]">
            <span className="font-ui font-bold" style={{ fontSize: "1.5cqw", letterSpacing: "0.2em", marginRight: "-0.2em" }}>
              NICE
            </span>
            <span className="font-display font-semibold leading-none text-holly" style={{ fontSize: "3.6cqw" }}>
              ✓
            </span>
            <span className="font-ui font-bold" style={{ fontSize: "1.5cqw", letterSpacing: "0.2em", marginRight: "-0.2em" }}>
              LIST
            </span>
          </div>
        </div>

        {/* Sparkle burst from the centre of the sign. */}
        <div key={`sparkles-${arrival}`} className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden="true">
          {SPARKLES.map((s, i) => (
            <span
              key={i}
              className="sparkle absolute"
              style={
                {
                  "--dx": s.dx,
                  "--dy": s.dy,
                  width: s.size,
                  height: s.size,
                  background: s.color,
                  animationDelay: s.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <div className="elf-bob absolute" style={{ left: "1.2cqw", bottom: "0.4cqw", width: "13cqw" }}>
        <SafeImage src="/img/elf.webp" className="block h-auto w-full" />
      </div>
    </div>
  );
}
