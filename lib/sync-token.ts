import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { queryOne, USER_COLS, type UserRow } from "@/lib/db";

// Token format: vhs_<userId>_<32 hex>. Only its SHA-256 is stored in the DB.
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export function newSyncToken(userId: number) {
  const token = `vhs_${userId}_${randomBytes(16).toString("hex")}`;
  return { token, hash: hash(token) };
}

/** The approved user a token belongs to, or null. */
export async function userFromSyncToken(token: string): Promise<UserRow | null> {
  const m = /^vhs_(\d{1,9})_[0-9a-f]{32}$/.exec(token);
  if (!m) return null;
  const row = await queryOne<UserRow & { sync_token_hash: string | null }>(
    `SELECT ${USER_COLS}, sync_token_hash FROM users WHERE id = ?`,
    [Number(m[1])],
  );
  if (!row?.sync_token_hash || !row.approved) return null;
  const a = Buffer.from(row.sync_token_hash);
  const b = Buffer.from(hash(token));
  return a.length === b.length && timingSafeEqual(a, b) ? row : null;
}
