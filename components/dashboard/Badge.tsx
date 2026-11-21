export default function Badge({
  tone,
  children,
}: {
  tone: "red" | "green" | "grey";
  children: React.ReactNode;
}) {
  const tones = {
    // Solid dark backgrounds so the badge also reads on light ribbons.
    red: "bg-[#2a0b09]/90 text-red-bright ring-red/50",
    green: "bg-[#06251a]/90 text-emerald-300 ring-emerald-400/40",
    grey: "bg-black/60 text-ash ring-white/20",
  };
  return (
    <span
      className={`inline-block px-2 py-0.5 font-display text-xs tracking-[0.2em] ring-1 ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
