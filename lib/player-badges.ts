import "server-only";
import { logActivity } from "@/lib/activity";
import { ACHIEVEMENTS, type Achievement, type Ctx } from "@/lib/achievements";
import { query, queryOne, run, type UserRow } from "@/lib/db";

export type BadgeState = { a: Achievement; value: number; earnedAt: number | null };

const count = async (sql: string, args: (string | number)[]) =>
  Number((await queryOne<{ n: number }>(sql, args))?.n ?? 0);

/**
 * Works out the player's badges, saves the ones newly earned (so the date
 * sticks) and puts a line in the activity feed for them. The first time ever
 * the badges are filled in quietly, so nobody floods the feed.
 */
export async function loadBadges(
  user: UserRow,
  levels: Record<number, number>,
  synced: boolean,
  persist = true, // false: just look, do not save or announce anything
): Promise<BadgeState[]> {
  const id = user.id;
  const [screenshots, rsvpYes, votes] = await Promise.all([
    count("SELECT COUNT(*) AS n FROM screenshots WHERE user_id = ?", [id]),
    count("SELECT COUNT(*) AS n FROM event_rsvp WHERE user_id = ? AND status = 'yes'", [id]),
    count("SELECT COUNT(*) AS n FROM poll_votes WHERE user_id = ?", [id]),
  ]);
  const joined = Date.parse(user.created_at.replace(" ", "T") + "Z");
  const ctx: Ctx = {
    levels,
    screenshots,
    rsvpYes,
    votes,
    memberDays: Number.isFinite(joined) ? Math.floor((Date.now() - joined) / 86_400_000) : 0,
    hasPhoto: !!user.image_updated,
    synced,
  };

  const saved = await query<{ key: string; at: number }>(
    "SELECT key, at FROM achievements WHERE user_id = ?",
    [id],
  );
  const at = new Map(saved.map((r) => [r.key, Number(r.at)]));
  const now = Date.now();

  const out: BadgeState[] = [];
  for (const a of ACHIEVEMENTS) {
    const value = a.value(ctx);
    let earnedAt = at.get(a.id) ?? null;
    if (earnedAt === null && value >= a.goal) {
      earnedAt = now;
      if (!persist) {
        out.push({ a, value, earnedAt });
        continue;
      }
      await run("INSERT OR IGNORE INTO achievements (user_id, key, at) VALUES (?, ?, ?)", [
        id,
        a.id,
        now,
      ]);
      if (saved.length > 0) {
        await logActivity(id, `${user.display_name} earned the "${a.name}" badge`);
      }
    }
    out.push({ a, value, earnedAt });
  }
  return out;
}
