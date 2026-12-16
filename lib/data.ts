import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { query } from "@/lib/db";
import { slug } from "@/lib/assets";
import { bosses as bossList, crew as fallbackCrew } from "@/lib/site";

// Public data for the home page. Cached, and refreshed with updateTag() from
// the server actions whenever a member changes something.

export async function getBosses() {
  "use cache";
  cacheTag("bosses");
  cacheLife("hours");
  const rows = await query<{ slug: string; defeated: number; note: string | null }>(
    "SELECT slug, defeated, note FROM bosses",
  );
  const state = new Map(rows.map((r) => [r.slug, r]));
  return bossList.map((b) => {
    const r = state.get(slug(b.name));
    return {
      ...b,
      defeated: r ? !!r.defeated : b.defeated,
      note: r?.defeated && r.note ? r.note : null,
    };
  });
}

// Players shown first on the home page, in this order (letters and digits
// only, lower case). Everyone else follows in the order they joined.
const CREW_FIRST = ["kira", "frosty", "1hpalpha", "hope7799"];
const crewRank = (name: string) => {
  const i = CREW_FIRST.indexOf(name.toLowerCase().replace(/[^a-z0-9]/g, ""));
  return i === -1 ? CREW_FIRST.length : i;
};

export async function getCrew() {
  "use cache";
  cacheTag("crew");
  cacheLife("hours");
  const rows = await query<{
    id: number;
    display_name: string;
    role_title: string;
    note: string;
    image_updated: number | null;
  }>(
    "SELECT id, display_name, role_title, note, image_updated FROM users WHERE approved = 1 ORDER BY id",
  );
  if (rows.length === 0) return fallbackCrew.map((c) => ({ ...c, image: null as string | null }));
  // Array.sort is stable, so people with the same rank stay in join order.
  return [...rows].sort((a, b) => crewRank(a.display_name) - crewRank(b.display_name)).map((r) => ({
    name: r.display_name,
    role: r.role_title,
    note: r.note || "Part of the crew.",
    // ?v= changes with every new photo, so browsers never show a stale one.
    image: r.image_updated ? `/api/crew-image/${r.id}?v=${r.image_updated}` : null,
  }));
}

export type ScreenshotRow = {
  id: number;
  user_id: number | null;
  caption: string;
  created_at: number;
  by: string | null;
  tag: string;
  likes: number;
};

// The cache keeps the list as a JSON string. A string always survives being
// stored and handed to a page, where database rows and other objects may not.
async function screenshotsJson(): Promise<string> {
  "use cache";
  cacheTag("screenshots");
  cacheLife("hours");
  const rows = await query<ScreenshotRow>(
    `SELECT s.id, s.user_id, s.caption, s.created_at, s.tag, u.display_name AS by,
            (SELECT COUNT(*) FROM screenshot_likes l WHERE l.screenshot_id = s.id) AS likes
     FROM screenshots s LEFT JOIN users u ON u.id = s.user_id
     ORDER BY s.id DESC LIMIT 500`,
  );
  return JSON.stringify(
    rows.map((r) => ({
      id: Number(r.id),
      user_id: r.user_id === null ? null : Number(r.user_id),
      caption: String(r.caption ?? ""),
      created_at: Number(r.created_at),
      by: r.by === null ? null : String(r.by),
      tag: String(r.tag ?? ""),
      likes: Number(r.likes ?? 0),
    })),
  );
}

// Older pictures that still have no small copy (the dashboard makes them).
export async function getMissingThumbs(limit = 30): Promise<number[]> {
  const rows = await query<{ id: number }>(
    "SELECT id FROM screenshots WHERE thumb IS NULL ORDER BY id DESC LIMIT ?",
    [limit],
  );
  return rows.map((r) => Number(r.id));
}

// Ids of the screenshots this player has liked (not cached: it is per player).
export async function getMyLikes(userId: number): Promise<number[]> {
  const rows = await query<{ screenshot_id: number }>(
    "SELECT screenshot_id FROM screenshot_likes WHERE user_id = ?",
    [userId],
  );
  return rows.map((r) => Number(r.screenshot_id));
}

// Newest first. The pictures themselves come from /api/screenshot/<id>.
export async function getScreenshots(): Promise<ScreenshotRow[]> {
  return JSON.parse(await screenshotsJson());
}

