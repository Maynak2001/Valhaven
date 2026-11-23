import "server-only";
import { query, queryOne, run } from "@/lib/db";

// A small history of "was the server up, and how many were on", for the
// uptime chart. Filled from two places: whenever the dashboard looks at the
// server, and by a scheduled call to /api/cron/sample (see the GitHub Action).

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

export type Sample = { at: number; up: number; players: number };

/** Samples of the last 24 hours, plus the uptime share over 24 h and 7 days. */
export async function loadHistory() {
  const now = Date.now();
  const day = await query<Sample>(
    "SELECT at, up, players FROM server_samples WHERE at >= ? ORDER BY at",
    [now - 86_400_000],
  );
  const week = await queryOne<{ n: number; u: number | null; first: number | null }>(
    "SELECT COUNT(*) AS n, SUM(up) AS u, MIN(at) AS first FROM server_samples WHERE at >= ?",
    [now - 7 * 86_400_000],
  );
  return {
    now,
    day: day.map((s) => ({ at: Number(s.at), up: Number(s.up), players: Number(s.players) })),
    weekSamples: Number(week?.n ?? 0),
    weekUp: Number(week?.u ?? 0),
    first: week?.first ? Number(week.first) : null,
  };
}
