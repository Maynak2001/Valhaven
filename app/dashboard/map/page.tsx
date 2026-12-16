import { Suspense } from "react";
import SectionTitle from "@/components/dashboard/SectionTitle";
import WorldMap, { type MapPin } from "@/components/dashboard/WorldMap";
import { requireMember } from "@/lib/auth";
import { query } from "@/lib/db";
import { CREW_COLORS, MASK_BYTES, WORLD_PIXELS, countBits, unpackMask, worldUid } from "@/lib/world-map";

export const metadata = { title: "World map" };

// "$enemy_eikthyr" -> "Eikthyr": the game stores some names as text keys.
const niceName = (n: string) =>
  n.startsWith("$") ? n.replace(/^\$(enemy_|piece_|location_)?/, "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : n;

async function loadExplored() {
  const rows = await query<{ user_id: number; name: string; explored: ArrayBuffer; pins: string; updated: number }>(
    `SELECT m.user_id, u.display_name AS name, m.explored, m.pins, m.updated
     FROM world_maps m JOIN users u ON u.id = m.user_id
     WHERE m.world = ? AND u.approved = 1
     ORDER BY m.user_id`,
    [worldUid() ?? ""],
  );
  const all = new Uint8Array(MASK_BYTES);
  const who: { name: string; pct: number; color: string }[] = [];
  const pins = new Map<string, MapPin>();
  let updated = 0;
  for (const r of rows) {
    const m = unpackMask(r.explored);
    if (!m) continue;
    for (let i = 0; i < MASK_BYTES; i++) all[i] |= m[i];
    // colour = place in this list, the same way /api/map/image counts
    who.push({ name: r.name, pct: (countBits(m) / WORLD_PIXELS) * 100, color: CREW_COLORS[who.length % CREW_COLORS.length] });
    updated = Math.max(updated, Number(r.updated));
    try {
      for (const p of JSON.parse(r.pins) as { n: string; x: number; z: number; t: number }[]) {
        const key = `${p.t}|${p.n}|${Math.round(p.x / 20)}|${Math.round(p.z / 20)}`;
        const have = pins.get(key);
        if (have) have.by.push(r.name);
        else pins.set(key, { n: niceName(p.n), x: p.x, z: p.z, t: p.t, by: [r.name] });
      }
    } catch {}
  }
  who.sort((a, b) => b.pct - a.pct);
  return { who, pins: [...pins.values()], total: (countBits(all) / WORLD_PIXELS) * 100, updated };
}

// The data is read inside a Suspense boundary so the page shell can show at once.
export default function MapPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
      <MapBody />
    </Suspense>
  );
}

async function MapBody() {
  await requireMember();
  const explored = worldUid() ? await loadExplored() : null;

  return (
    <div className="space-y-8">
      {explored && (
        <section>
          <SectionTitle hint="Everywhere the crew has walked, sailed or flown. Read from their characters by the sync program.">
            World map
          </SectionTitle>
          {explored.who.length === 0 ? (
            <p className="panel p-6 text-sm text-ash/60">
              Nothing yet. Update the sync program (the Connection page has the download); it sends the map next time the game saves.
            </p>
          ) : (
            <>
              <WorldMap
                src={`/api/map/image?f=fog&v=${explored.updated}`}
                crewSrc={`/api/map/image?mode=crew&v=${explored.updated}`}
                pins={explored.pins}
              />
              <p className="mt-6 font-display text-xs tracking-[0.3em] text-red-bright/80">
                Together: {explored.total.toFixed(1)}% of the world
              </p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {explored.who.map((w) => (
                  <li key={w.name} className="panel flex items-center justify-between gap-4 px-4 py-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2 text-paper">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: w.color }} aria-hidden="true" />
                      <span className="truncate">{w.name}</span>
                    </span>
                    <span className="font-display tabular-nums text-red-bright">{w.pct.toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}