import { loadHistory } from "@/lib/server-samples";

const BUCKETS = 48; // 24 hours in 30 minute steps
const STEP = 30 * 60_000;

const pct = (up: number, n: number) => (n === 0 ? null : Math.round((up / n) * 1000) / 10);

// The last 24 hours of the Valheim server: a strip that is green when it was
// up, and bars for how many players were on.
export default async function UptimeChart() {
  const h = await loadHistory();
  if (h.weekSamples === 0 && h.day.length === 0) return null;

  const start = h.now - BUCKETS * STEP;
  const cells = Array.from({ length: BUCKETS }, () => ({ n: 0, up: 0, players: 0 }));
  for (const s of h.day) {
    const i = Math.min(BUCKETS - 1, Math.floor((s.at - start) / STEP));
    if (i < 0) continue;
    cells[i].n++;
    cells[i].up += s.up;
    cells[i].players = Math.max(cells[i].players, s.players);
  }
  const peak = Math.max(0, ...cells.map((c) => c.players));
  const scale = Math.max(4, peak);

  const dayUp = h.day.reduce((n, s) => n + s.up, 0);
  const day = pct(dayUp, h.day.length);
  const week = pct(h.weekUp, h.weekSamples);
  const young = h.day.length < 6;

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <p className="font-display text-lg tracking-[0.1em] text-paper">Last 24 hours</p>
        <dl className="flex gap-6 text-right">
          {[
            ["Uptime (24 h)", day === null ? "-" : `${day}%`],
            ["Uptime (7 days)", week === null ? "-" : `${week}%`],
            ["Most players", peak > 0 ? String(peak) : "-"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[0.65rem] uppercase tracking-[0.2em] text-ash/50">{label}</dt>
              <dd className="font-display text-xl text-paper">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div
        className="mt-5 flex h-3 gap-[2px]"
        role="img"
        aria-label={`Server uptime, last 24 hours: ${day ?? "no data"}%`}
      >
        {cells.map((c, i) => {
          const ago = Math.round(((BUCKETS - 1 - i) * STEP) / 3_600_000 * 10) / 10;
          const tone =
            c.n === 0
              ? "bg-white/10"
              : c.up === c.n
                ? "bg-emerald-400"
                : c.up === 0
                  ? "bg-red-bright"
                  : "bg-amber-300";
          const what = c.n === 0 ? "no data" : c.up === c.n ? "online" : c.up === 0 ? "offline" : "went down";
          return (
            <span
              key={i}
              title={`${ago === 0 ? "now" : `${ago} h ago`}: ${what}${c.n > 0 && c.up > 0 ? `, ${c.players} players` : ""}`}
              className={`min-w-0 flex-1 ${tone}`}
            />
          );
        })}
      </div>
      <div className="mt-2 flex h-14 items-end gap-[2px]" aria-hidden="true">
        {cells.map((c, i) => (
          <span
            key={i}
            className={`min-w-0 flex-1 ${c.players > 0 ? "bg-emerald-400/60" : "bg-white/[0.04]"}`}
            style={{ height: `${c.players > 0 ? Math.max(8, (c.players / scale) * 100) : 6}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[0.65rem] uppercase tracking-[0.2em] text-ash/40">
        <span>24 h ago</span>
        <span>now</span>
      </div>
      {young && (
        <p className="mt-3 text-xs text-ash/50">
          Just started collecting. The chart fills up as the server is checked every few minutes.
        </p>
      )}
    </div>
  );
}
