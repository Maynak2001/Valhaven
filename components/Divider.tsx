// Knotwork divider: a hairline with an interlaced ornament in the middle.
export default function Divider() {
  return (
    <div
      className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-2"
      aria-hidden="true"
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-line" />
      <svg viewBox="0 0 64 24" className="h-6 w-16 text-paper/70" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M2 12h12M50 12h12" />
        <path d="M14 12c4-8 10-8 14 0s10 8 14 0" />
        <path d="M14 12c4 8 10 8 14 0s10-8 14 0" />
        <path d="M32 4l5 8-5 8-5-8z" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-line" />
    </div>
  );
}
