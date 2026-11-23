import "server-only";
import { query } from "@/lib/db";

export type Announcement = { text: string; by: string; at: number };

/** The message admins pinned on the dashboard, or null. Kept in the kv table. */
export async function getAnnouncement(): Promise<Announcement | null> {
  const rows = await query<{ value: string }>("SELECT value FROM kv WHERE key = 'announcement'");
  if (!rows[0]) return null;
  try {
    const a = JSON.parse(rows[0].value) as Announcement;
    return a && typeof a.text === "string" && a.text ? a : null;
  } catch {
    return null;
  }
}
