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
      <h2 className="flex items-center gap-3 font-display text-2xl tracking-[0.2em] text-paper sm:text-3xl">
        <span className="h-2 w-2 rotate-45 bg-red-bright" aria-hidden="true" />
        {children}
      </h2>
      {hint && <p className="mt-2 font-serif text-lg italic text-ash/75">{hint}</p>}
      <div className="mt-3 h-px bg-gradient-to-r from-red/60 via-red/20 to-transparent" />
    </div>
  );
}
