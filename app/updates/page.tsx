import { RELEASES, SITE_VERSION } from "@/lib/updates";

export const metadata = { title: "Updates" };

const TAG = {
  New: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  Better: "border-red/40 bg-red/10 text-red-bright",
  Fix: "border-amber-300/40 bg-amber-300/10 text-amber-200",
} as const;

export default function UpdatesPage() {
  return (
    <main className="min-h-screen flex-1 bg-[radial-gradient(ellipse_at_50%_0%,#241a10,#000_70%)] pb-24 pt-32">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <p className="label justify-center after:hidden">What is new</p>
        <h1 className="h-rune mt-5 text-5xl sm:text-6xl">Updates</h1>
        <p className="mt-4 text-sm uppercase tracking-[0.25em] text-ash/70">
          Version {SITE_VERSION}
        </p>
      </div>

      <div className="mx-auto mt-14 max-w-3xl px-8">
        <ol className="relative space-y-6 border-l border-white/10 pl-6">
          {RELEASES.map((r) => (
            <li key={r.version} className="relative">
              <span
                className={`absolute -left-[1.85rem] top-2 h-2.5 w-2.5 rounded-full ${r.version === SITE_VERSION ? "bg-emerald-400 shadow-[0_0_10px_#34d399]" : "bg-red-bright"}`}
                aria-hidden="true"
              />
              <div className="panel p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-2xl text-paper">
                    v{r.version}
                  </h2>
                  {r.version === SITE_VERSION && (
                    <span className="border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.2em] text-emerald-300">
                      Current
                    </span>
                  )}
                  <time
                    dateTime={r.date}
                    className="ml-auto text-xs text-ash/50"
                  >
                    {new Date(`${r.date}T12:00:00Z`).toLocaleDateString(
                      "en-GB",
                      {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC",
                      },
                    )}
                  </time>
                </div>
                <p className="mt-1 text-sm text-ash/60">{r.title}</p>
                <ul className="mt-4 space-y-2 text-sm text-ash/80">
                  {r.changes.map((c) => (
                    <li key={c.text} className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 w-16 shrink-0 border px-1.5 py-0.5 text-center text-[0.6rem] uppercase tracking-[0.15em] ${TAG[c.tag]}`}
                      >
                        {c.tag}
                      </span>
                      <span>{c.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
