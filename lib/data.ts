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
  return rows.map((r) => ({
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
};

// Newest first. The pictures themselves come from /api/screenshot/<id>.
export async function getScreenshots(): Promise<ScreenshotRow[]> {
  "use cache";
  cacheTag("screenshots");
  cacheLife("hours");
  return query<ScreenshotRow>(
    `SELECT s.id, s.user_id, s.caption, s.created_at, u.display_name AS by
     FROM screenshots s LEFT JOIN users u ON u.id = s.user_id
     ORDER BY s.id DESC LIMIT 80`,
  );
}
