import "server-only";
import { run } from "@/lib/db";

/** Adds a line to the dashboard's activity feed. */
export async function logActivity(userId: number | null, text: string) {
  await run("INSERT INTO activity (at, user_id, text) VALUES (?, ?, ?)", [
    Date.now(),
    userId,
    text.slice(0, 200),
  ]);
}
