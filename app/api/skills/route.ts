import { run } from "@/lib/db";
import { cleanSkills } from "@/lib/skills";
import { userFromSyncToken } from "@/lib/sync-token";
import { worldUid } from "@/lib/world-map";

// Called by the Valhaven sync program on the player's PC.
// POST { characters: [{ name, skills: [{ type, level }] }] } with
// "Authorization: Bearer <token from the dashboard>".
export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const user = await userFromSyncToken(token);
  if (!user) return Response.json({ error: "Invalid token" }, { status: 401 });

  const text = await req.text();
  if (text.length > 10_000) return Response.json({ error: "Too large" }, { status: 413 });
  let body: { characters?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }
  const list = body.characters;
  if (!Array.isArray(list) || list.length === 0 || list.length > 20) {
    return Response.json({ error: "Bad characters" }, { status: 400 });
  }
  const clean: { name: string; skills: string }[] = [];
  for (const c of list as { name?: unknown; skills?: unknown }[]) {
    const name = String(c?.name ?? "").trim().slice(0, 40);
    const skills = cleanSkills(c?.skills);
    if (!name || !skills) return Response.json({ error: "Bad skills" }, { status: 400 });
    clean.push({ name, skills: JSON.stringify(skills) });
  }

  const now = Date.now();
  for (const c of clean) {
    await run(
      `INSERT INTO characters (user_id, name, skills, updated) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, name) DO UPDATE SET skills = excluded.skills, updated = excluded.updated`,
      [user.id, c.name, c.skills, now],
    );
  }
  // A character that is gone from the PC is gone from the site too.
  await run(
    `DELETE FROM characters WHERE user_id = ? AND name NOT IN (${clean.map(() => "?").join(",")})`,
    [user.id, ...clean.map((c) => c.name)],
  );
  // `world` tells the sync program which world's map to send (see /api/map).
  return Response.json({ ok: true, world: worldUid() });
}
