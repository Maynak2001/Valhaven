import "server-only";
import { query, USER_COLS, type UserRow } from "@/lib/db";

export type CharRow = { user_id: number; name: string; skills: string; updated: number };

/**
 * Everyone's synced characters, plus the one card per player the Skills and
 * Leaderboard pages use: the character they chose, else the one saved last.
 */
export async function loadCharacters(user: UserRow) {
  const charRows = await query<CharRow>(
    "SELECT user_id, name, skills, updated FROM characters ORDER BY updated DESC",
  );
  const people = await query<UserRow>(
    `SELECT ${USER_COLS} FROM users WHERE approved = 1 AND id IN (SELECT user_id FROM characters)`,
  );
  const skillCards = people
    .map((m) => {
      const mine = charRows.filter((c) => c.user_id === m.id);
      const shown = mine.find((c) => c.name === m.main_character) ?? mine[0];
      return { m, shown, count: mine.length };
    })
    .sort((a, b) => b.shown.updated - a.shown.updated);
  const myChars = charRows.filter((c) => c.user_id === user.id);
  const myShown = myChars.find((c) => c.name === user.main_character) ?? myChars[0];
  return { skillCards, myChars, myShown };
}

/** Events that have not started yet, or started within the last few hours. */
export function upcomingEvents() {
  return query<{ id: number; title: string; note: string; starts_at: number }>(
    "SELECT id, title, note, starts_at FROM events WHERE starts_at > ? ORDER BY starts_at",
    [Date.now() - 3 * 3600_000],
  );
}
