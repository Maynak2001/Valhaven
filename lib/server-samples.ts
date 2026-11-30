import "server-only";
import { query, queryOne, run } from "@/lib/db";

// A small history of "was the server up, and how many were on", for the
// uptime chart. Filled from three places: whenever the dashboard looks at the
// server, by the chart itself while somebody keeps the dashboard open, and by
// a scheduled call to /api/cron/sample (see the GitHub Action).

const MIN_GAP = 4 * 60_000; // at most one sample every 4 minutes
const KEEP = 30 * 86_400_000; // forget samples older than 30 days

export async function recordSample(up: boolean, players: number) {
  const now = Date.now();
  const last = await queryOne<{ at: number }>("SELECT MAX(at) AS at FROM server_samples");
  if (last?.at && now - Number(last.at) < MIN_GAP) return;
  await run("INSERT OR IGNORE INTO server_samples (at, up, players) VALUES (?, ?, ?)", [
    now,
    up ? 1 : 0,
    up ? players : 0,
  ]);
  await run("DELETE FROM server_samples WHERE at < ?", [now - KEEP]);
}

/** [time in ms, 1 if the server was up, players]. Short arrays keep the page small. */
export type Sample = [number, number, number];

/**
 * Samples newer than `since` (0 = everything we keep, 30 days). Samples older
 * than two days are thinned to one per half hour, keeping any "down" sample,
 * so the page stays light but outages never disappear.
 */
export async function loadSamples(since = 0): Promise<{ now: number; samples: Sample[] }> {
  const now = Date.now();
  const from = Math.max(since, now - KEEP);
  const rows = await query<{ at: number; up: number; players: number }>(
    "SELECT at, up, players FROM server_samples WHERE at > ? ORDER BY at",
    [from],
  );
  let samples: Sample[] = rows.map((r) => [Number(r.at), Number(r.up), Number(r.players)]);

  if (since === 0 && samples.length > 600) {
    const cut = now - 2 * 86_400_000;
    const HALF = 30 * 60_000;
    const old = new Map<number, Sample>();
    const recent: Sample[] = [];
    for (const s of samples) {
      if (s[0] >= cut) {
        recent.push(s);
        continue;
      }
      const key = Math.floor(s[0] / HALF);
      const kept = old.get(key);
      // a down sample wins, then the one with more players
      if (!kept || (kept[1] === 1 && s[1] === 0) || (kept[1] === s[1] && s[2] > kept[2])) {
        old.set(key, s);
      }
    }
    samples = [...old.values(), ...recent].sort((a, b) => a[0] - b[0]);
  }
  return { now, samples };
}
