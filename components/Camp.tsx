import { forest } from "@/components/Scene";

// Campfire at night, drawn as SVG. Deterministic, no randomness.
const trees = forest(9, 20, 420, 150, 130, 70, 760);
const treesBack = forest(4, 26, 400, 110, 90, 56, 760);

export default function Camp() {
  return (
    <svg
      viewBox="0 0 720 440"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      role="img"
      aria-label="A campfire in a dark pine forest"
    >
      <defs>
        <linearGradient id="camp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070c10" />
          <stop offset="1" stopColor="#13262c" />
        </linearGradient>
        <radialGradient id="fire-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff9a3c" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#d9552b" stopOpacity="0.25" />
          <stop offset="1" stopColor="#d9552b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#d9300f" />
          <stop offset="0.5" stopColor="#ff8a1f" />
          <stop offset="1" stopColor="#ffe28a" />
        </linearGradient>
      </defs>

      <rect width="720" height="440" fill="url(#camp-sky)" />
      <path d={treesBack} fill="#0c1a1f" />
      <path d={trees} fill="#060d10" />

      <ellipse cx="360" cy="360" rx="260" ry="170" fill="url(#fire-glow)" />

      {/* ground */}
      <rect y="400" width="720" height="40" fill="#050809" />
      <ellipse cx="360" cy="402" rx="120" ry="12" fill="#0b0f11" />

      {/* logs */}
      <path d="M300 396l92-22 6 12-92 22z" fill="#2b1a0e" />
      <path d="M420 396l-92-22-6 12 92 22z" fill="#3a2412" />

      {/* flames */}
      <path
        d="M360 378c-34-4-44-34-26-60 6-9 6-20 2-30 16 8 24 20 24 34 6-14 18-24 20-44 22 22 34 52 20 80-8 14-22 22-40 20z"
        fill="url(#flame)"
      />
      <path
        d="M360 378c-14-2-20-16-12-30 6-8 6-14 4-20 10 6 14 14 12 22 6-6 10-12 10-20 12 14 12 36-4 46-4 2-8 3-10 2z"
        fill="#fff2b8"
        opacity="0.85"
      />
    </svg>
  );
}
