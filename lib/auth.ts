import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { queryOne, USER_COLS, type UserRow } from "@/lib/db";
import { SESSION_COOKIE, readSessionValue } from "@/lib/session";

/** Current user from the session cookie, or null. Re-reads the DB every time. */
export const getCurrentUser = cache(async function getCurrentUser(): Promise<UserRow | null> {
  await connection(); // session expiry uses the current time, so wait for a real request
  const id = readSessionValue((await cookies()).get(SESSION_COOKIE)?.value);
  if (id == null) return null;
  return (await queryOne<UserRow>(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [id])) ?? null;
});

/** Approved crew member, else redirect. Call this first in every server action. */
export async function requireMember(): Promise<UserRow> {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/discord");
  if (!user.approved) redirect("/dashboard");
  return user;
}

export async function requireAdmin(): Promise<UserRow> {
  const user = await requireMember();
  if (!user.is_admin) redirect("/dashboard");
  return user;
}
