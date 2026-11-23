import "server-only";
import { cacheLife } from "next/cache";
import { queryServer, type ServerStatus } from "@/lib/a2s";
import { query, run } from "@/lib/db";
import { recordSample } from "@/lib/server-samples";
import { panelConfig, panelLogs, panelState } from "@/lib/panel";
import { applyLog, type Online } from "@/lib/valheim-log";

export type Status = ServerStatus | "not-configured" | "unavailable";

async function kvGet(key: string): Promise<string | null> {
  const rows = await query<{ value: string }>("SELECT value FROM kv WHERE key = ?", [key]);
  return rows[0]?.value ?? null;
}
function kvSet(key: string, value: string) {
  return run(
    "INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [key, value],
  );
}

// Through the game host's panel: on/off is exact, players come from the
// console log. The panel only keeps the last ~150 lines, so who is online is
// remembered in the database between looks.
async function fromPanel(c: NonNullable<ReturnType<typeof panelConfig>>): Promise<Status> {
  const state = await panelState(c);
  if (!state) return "unavailable";
  if (state !== "running") {
    await kvSet("online", "{}");
    return { online: false };
  }

  let online: Online = {};
  try {
    online = JSON.parse((await kvGet("online")) ?? "{}") as Online;
  } catch {}
  const since = Number(await kvGet("log_cursor")) || 0;

  const lines = await panelLogs(c);
  if (lines) {
    const out = applyLog(lines, since, online);
    online = out.online;
    await kvSet("online", JSON.stringify(online));
    await kvSet("log_cursor", String(out.last));
  }
  const names = Object.values(online);
  return { online: true, name: "", map: "", players: names.length, max: 0, names };
}

async function check(): Promise<Status> {
  const panel = panelConfig();
  if (panel) return fromPanel(panel);

  const host = process.env.VALHEIM_SERVER_HOST;
  if (!host) return "not-configured";
  const port = Number(process.env.VALHEIM_QUERY_PORT) || 2457;
  return queryServer(host, port);
}

// Keeps the uptime chart filled (it skips "not configured" and "unavailable").
async function remember(s: Status) {
  if (typeof s === "object") await recordSample(s.online, s.online ? s.players : 0);
}

// Set the PANEL_* values (best), or VALHEIM_SERVER_HOST (+ VALHEIM_QUERY_PORT)
// for servers that answer the Steam query. Cached for a minute so a busy
// dashboard does not flood the panel.
export async function getServerStatus(): Promise<Status> {
  "use cache";
  cacheLife("minutes");
  const s = await check();
  await remember(s);
  return s;
}

/** A fresh look, not cached. Used by the scheduled call that fills the chart. */
export async function sampleServerNow(): Promise<Status> {
  const s = await check();
  await remember(s);
  return s;
}
