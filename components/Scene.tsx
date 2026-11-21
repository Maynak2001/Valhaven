// Night-forest banner for the hero, drawn as SVG. Everything is deterministic
// (no randomness) so server and client markup always match.

function pine(x: number, h: number, w: number, base: number) {
  const top = base - h;
  const tiers = [0, 1, 2, 3].map((t) => {
    const y0 = top + t * h * 0.2;
    const y1 = top + (t + 1) * h * 0.34;
    const half = (w / 2) * (0.42 + t * 0.2);
    return `M${x} ${y0}L${x + half} ${y1}L${x - half} ${y1}Z`;
  });
  const trunk = `M${x - 3} ${base}V${top + h * 0.9}H${x + 3}V${base}Z`;
  return tiers.join("") + trunk;
}

export function forest(
  seed: number,
  count: number,
  base: number,
  minH: number,
  spread: number,
  width: number,
  span = 1500,
) {
  return Array.from({ length: count }, (_, i) => {
    const x = (i * span) / count + ((i * seed) % 29) - 30;
    const h = minH + ((i * seed * 7) % spread);
    const w = width + ((i * seed * 5) % 24);
    return pine(x, h, w, base);
  }).join("");
}

const farTrees = forest(13, 46, 760, 100, 60, 54);
const midTrees = forest(7, 34, 840, 110, 60, 70);
const nearTrees = forest(5, 22, 900, 150, 90, 100);

const stars = [
  [90, 80], [210, 150], [330, 60], [440, 190], [560, 110], [690, 70],
  [770, 220], [880, 90], [960, 170], [1180, 60], [1260, 200], [1370, 120],
  [150, 260], [520, 280], [1050, 250], [1320, 290],
];

export default function Scene() {
  return (
    <svg
      viewBox="0 260 1440 640"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 -z-10 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070d11" />
          <stop offset="0.6" stopColor="#10242d" />
          <stop offset="1" stopColor="#1a3a44" />
        </linearGradient>
        <radialGradient id="moon-halo">
          <stop offset="0" stopColor="#bcd6df" stopOpacity="0.35" />
          <stop offset="1" stopColor="#bcd6df" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fa3ad" stopOpacity="0" />
          <stop offset="1" stopColor="#7fa3ad" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.8" stopColor="#0f1213" stopOpacity="0" />
          <stop offset="1" stopColor="#0f1213" stopOpacity="1" />
        </linearGradient>
      </defs>

      <rect y="260" width="1440" height="640" fill="url(#sky)" />

      {stars.map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y + 230}
          r="1.2"
          fill="#dbe8ee"
          opacity="0.7"
        />
      ))}

      <circle cx="1130" cy="400" r="190" fill="url(#moon-halo)" />
      <circle cx="1130" cy="400" r="36" fill="#e4eef2" />

      <path
        d="M0 640L110 590L210 625L350 540L470 610L600 555L720 620L860 520L990 600L1110 545L1230 610L1340 560L1440 600V900H0Z"
        fill="#12292f"
      />
      <path d={farTrees} fill="#0e2025" />
      <rect y="620" width="1440" height="280" fill="url(#mist)" />
      <path d={midTrees} fill="#0a161a" />
      <path d={nearTrees} fill="#050a0c" />
      <rect y="880" width="1440" height="20" fill="#050a0c" />
      <rect y="260" width="1440" height="640" fill="url(#fade)" />
    </svg>
  );
}
