import { run } from "@/lib/db";
import { userFromSyncToken } from "@/lib/sync-token";
import { cleanPins, unpackMask, worldUid } from "@/lib/world-map";

// Called by the Valhaven sync program after it reads a character: the part of
// the world that player has explored, plus their map pins.
// POST { world, explored: <base64 gzip of a 524288 byte bit mask>, pins: [{ n, x, z, t }] }
// with "Authorization: Bearer <token from the dashboard>".
export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const user = await userFromSyncToken(token);
  if (!user) return Response.json({ error: "Invalid token" }, { status: 401 });

  const world = worldUid();
  if (!world) return Response.json({ error: "No world set" }, { status: 409 });

  const text = await req.text();
  if (text.length > 1_000_000) return Response.json({ error: "Too large" }, { status: 413 });
  let body: { world?: unknown; explored?: unknown; pins?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }
  if (String(body.world) !== world) return Response.json({ error: "Wrong world" }, { status: 400 });

  const gz = Buffer.from(String(body.explored ?? ""), "base64");
  if (gz.length === 0 || gz.length > 400_000 || !unpackMask(gz)) {
    return Response.json({ error: "Bad map" }, { status: 400 });
  }
  const pins = cleanPins(body.pins ?? []);
  if (!pins) return Response.json({ error: "Bad pins" }, { status: 400 });

  await run(
    `INSERT INTO world_maps (user_id, world, explored, pins, updated) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET world = excluded.world, explored = excluded.explored,
       pins = excluded.pins, updated = excluded.updated`,
    [user.id, world, gz, JSON.stringify(pins), Date.now()],
  );
  return Response.json({ ok: true });
}
