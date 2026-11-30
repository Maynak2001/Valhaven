// Centered chapter heading: "Chapter I", a big title, a gold ornament and a
// line of storybook text underneath.
export default function SectionHead({
  no,
  label,
  title,
  children,
}: {
  no: string;
  label: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mx-auto max-w-3xl text-center">
      <p className="font-display text-xs tracking-[0.45em] text-red-bright">
        Chapter {no} <span className="mx-2 text-paper/30">·</span> {label}
      </p>
      <h2 className="h-rune mt-4 text-5xl sm:text-7xl">{title}</h2>
      <svg viewBox="0 0 240 20" className="mx-auto mt-6 h-5 w-60 text-red" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
        <path d="M0 10h96M144 10h96" />
        <path d="M108 10l12-8 12 8-12 8z" fill="currentColor" fillOpacity="0.35" />
        <path d="M96 10c4-5 8-5 12 0M132 10c4 5 8 5 12 0" />
      </svg>
      {children && <p className="mt-5 font-serif text-xl italic leading-snug text-paper/75 sm:text-2xl">{children}</p>}
    </header>
  );
}
