// Shown while a dashboard page loads. It also gives every page its own
// Suspense boundary, so moving between pages is instant.
export default function Loading() {
  return (
    <div className="animate-pulse space-y-8" aria-hidden="true">
      <div className="h-9 w-2/3 bg-white/5" />
      <div className="h-24 bg-white/5" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 bg-white/5" />
        ))}
      </div>
      <div className="h-80 bg-white/5" />
    </div>
  );
}
