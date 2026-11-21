// Reads who is on the server from Valheim's console log.
//
//   "Got character ZDOID from SukuNa : 102841291:5"  -> SukuNa is in the world
//   "Destroying abandoned ... zdo 102841291:5 owner 102841291" -> that player left
//   "Connections 0 ZDOS:..." -> periodic head count
//
// The "Player joined ... now N player(s)" lines are ignored on purpose: they
// repeat on reconnects and the number drifts.

export type Online = Record<string, string>; // owner id -> player name

const STAMP = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d):(\d\d): (.*)$/;
const CHARACTER = /^Got character ZDOID from (.+?) : (-?\d+):(-?\d+)\s*$/;
const DESTROYED = /^Destroying abandoned non persistent zdo (-?\d+):-?\d+ owner (-?\d+)\s*$/;
const CONNECTIONS = /^\s*Connections (\d+)\b/;

/** Log time as a sortable number. Only compared with other log times. */
export function stamp(line: string): { at: number; text: string } | null {
  const m = STAMP.exec(line.replace(/\r$/, ""));
  if (!m) return null;
  const at = Date.UTC(+m[3], +m[1] - 1, +m[2], +m[4], +m[5], +m[6]);
  return { at, text: m[7] };
}

/** Applies log lines newer than `since` (inclusive) to `online`. */
export function applyLog(
  lines: string[],
  since: number,
  online: Online,
): { online: Online; last: number } {
  const next: Online = { ...online };
  let last = since;
  for (const line of lines) {
    const s = stamp(line);
    if (!s || s.at < since) continue;
    last = Math.max(last, s.at);

    const c = CHARACTER.exec(s.text);
    if (c) {
      const [, name, owner] = c;
      if (owner === "0") continue; // respawn marker, not a join
      // The same person coming back gets a new id; drop the old one.
      for (const k of Object.keys(next)) if (next[k] === name) delete next[k];
      next[owner] = name.slice(0, 40);
      continue;
    }
    const d = DESTROYED.exec(s.text);
    if (d) {
      delete next[d[2]];
      continue;
    }
    const n = CONNECTIONS.exec(s.text);
    if (n && n[1] === "0") {
      for (const k of Object.keys(next)) delete next[k];
    }
  }
  return { online: next, last };
}
