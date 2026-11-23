// Heading used for every block on the dashboard and the crew profile pages.
export default function SectionTitle({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl tracking-[0.2em] text-paper sm:text-3xl">
        {children}
      </h2>
      {hint && <p className="mt-1 text-sm text-ash/60">{hint}</p>}
      <div className="mt-3 h-px bg-gradient-to-r from-paper/30 to-transparent" />
    </div>
  );
}
