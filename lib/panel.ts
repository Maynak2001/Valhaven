import "server-only";
import WebSocket from "ws";

// Pterodactyl panel (the game host's control panel). Set PANEL_URL,
// PANEL_SERVER_ID and PANEL_API_KEY (Account -> API Credentials).
export function panelConfig() {
  const base = process.env.PANEL_URL?.replace(/\/$/, "");
  const id = process.env.PANEL_SERVER_ID;
  const key = process.env.PANEL_API_KEY;
  return base && id && key ? { base, id, key } : null;
}

type Config = NonNullable<ReturnType<typeof panelConfig>>;

function headers(c: Config) {
  return { Authorization: `Bearer ${c.key}`, Accept: "application/json" };
}

/** "running", "offline", "starting" or "stopping"; null if the panel is unreachable. */
export async function panelState(c: Config): Promise<string | null> {
  try {
    const res = await fetch(`${c.base}/api/client/servers/${c.id}/resources`, {
      headers: headers(c),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { attributes?: { current_state?: string } };
    return json.attributes?.current_state ?? null;
  } catch {
    return null;
  }
}

/** The last ~150 console lines, or null if the panel is unreachable. */
export async function panelLogs(c: Config): Promise<string[] | null> {
  try {
    const res = await fetch(`${c.base}/api/client/servers/${c.id}/websocket`, {
      headers: headers(c),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const { data } = (await res.json()) as { data: { token: string; socket: string } };

    return await new Promise<string[] | null>((resolve) => {
      const lines: string[] = [];
      // The panel's node only accepts sockets that say they come from the panel.
      const ws = new WebSocket(data.socket, { origin: c.base });
      let quiet: ReturnType<typeof setTimeout> | undefined;
      const finish = (out: string[] | null) => {
        clearTimeout(hard);
        clearTimeout(quiet);
        ws.removeAllListeners();
        ws.on("error", () => {});
        ws.close();
        resolve(out);
      };
      const hard = setTimeout(() => finish(lines.length ? lines : null), 6000);
      ws.on("open", () => ws.send(JSON.stringify({ event: "auth", args: [data.token] })));
      ws.on("error", () => finish(null));
      ws.on("message", (raw) => {
        const m = JSON.parse(String(raw)) as { event: string; args?: string[] };
        if (m.event === "auth success") {
          ws.send(JSON.stringify({ event: "send logs", args: [null] }));
        } else if (m.event === "console output" && m.args?.[0] !== undefined) {
          lines.push(m.args[0]);
          // The backlog arrives in a burst; stop shortly after it ends.
          clearTimeout(quiet);
          quiet = setTimeout(() => finish(lines), 700);
        }
      });
    });
  } catch {
    return null;
  }
}
