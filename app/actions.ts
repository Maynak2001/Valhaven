"use server";

import { cookies } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { slug } from "@/lib/assets";
import { requireAdmin, requireMember } from "@/lib/auth";
import { RIBBONS } from "@/lib/ribbons";
import { logActivity } from "@/lib/activity";
import { notifyDiscord, safe } from "@/lib/discord";
import { queryOne, run } from "@/lib/db";
import { newSyncToken } from "@/lib/sync-token";
import { SESSION_COOKIE } from "@/lib/session";
import { bosses } from "@/lib/site";

const text = (v: FormDataEntryValue | null, max: number) =>
  String(v ?? "").trim().slice(0, max);

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}

export type FormState = { ok: boolean; message: string } | null;

export async function updateProfile(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireMember();
  const name = text(formData.get("display_name"), 40) || user.display_name;
  const role = text(formData.get("role_title"), 30) || "Crew";
  const note = text(formData.get("note"), 280);
  await run(
    "UPDATE users SET display_name = ?, role_title = ?, note = ? WHERE id = ?",
    [name, role, note, user.id],
  );
  updateTag("crew");
  revalidatePath("/dashboard");
  return { ok: true, message: "Profile saved." };
}

// The browser re-encodes the picture to a JPEG of a fixed size before upload.
// The server still checks size and the JPEG signature, never the client.
const MAX_IMAGE_BYTES = 900_000;

export async function uploadPhoto(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireMember();
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Choose a picture first." };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, message: "That picture is too large." };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return { ok: false, message: "Only JPEG pictures are accepted." };
  }
  await run("UPDATE users SET image = ?, image_updated = ? WHERE id = ?", [
    bytes,
    Date.now(),
    user.id,
  ]);
  updateTag("crew");
  revalidatePath("/dashboard");
  return { ok: true, message: "Photo updated." };
}

export async function removePhoto() {
  const user = await requireMember();
  await run("UPDATE users SET image = NULL, image_updated = NULL WHERE id = ?", [
    user.id,
  ]);
  updateTag("crew");
  revalidatePath("/dashboard");
}

export async function setRibbon(formData: FormData) {
  const user = await requireMember();
  const id = text(formData.get("ribbon"), 20);
  if (!RIBBONS.some((r) => r.id === id)) return; // only known ribbons
  await run("UPDATE users SET ribbon = ? WHERE id = ?", [id, user.id]);
  revalidatePath("/dashboard");
}

// Makes a new sync token (the old one stops working). Shown to the user once.
export async function createSyncToken(): Promise<{ token: string }> {
  const user = await requireMember();
  const { token, hash } = newSyncToken(user.id);
  await run("UPDATE users SET sync_token_hash = ? WHERE id = ?", [hash, user.id]);
  return { token };
}

// The player picks which of their characters the dashboard shows.
export async function setMainCharacter(formData: FormData) {
  const user = await requireMember();
  const name = text(formData.get("name"), 40);
  const row = await queryOne(
    "SELECT 1 FROM characters WHERE user_id = ? AND name = ?",
    [user.id, name],
  );
  if (!row) return; // only characters that really are theirs
  await run("UPDATE users SET main_character = ? WHERE id = ?", [name, user.id]);
  revalidatePath("/dashboard");
}

// Turns the sync off: the token stops working (the program then stops itself)
// and the synced skills are deleted.
export async function disconnectSync() {
  const user = await requireMember();
  await run("UPDATE users SET sync_token_hash = NULL, main_character = NULL WHERE id = ?", [
    user.id,
  ]);
  await run("DELETE FROM characters WHERE user_id = ?", [user.id]);
  revalidatePath("/dashboard");
}

export async function toggleBoss(formData: FormData) {
  // Only admins may change boss progress (checked here, not just in the UI).
  const user = await requireAdmin();
  const key = text(formData.get("slug"), 60);
  // Only known bosses, never trust the client.
  const boss = bosses.find((b) => slug(b.name) === key);
  if (!boss) return;
  const note = text(formData.get("note"), 120);

  const row = await queryOne<{ defeated: number }>(
    "SELECT defeated FROM bosses WHERE slug = ?",
    [key],
  );
  const now = !(row ? !!row.defeated : boss.defeated); // the new state
  await run(
    `INSERT INTO bosses (slug, defeated, defeated_by, defeated_at, note)
     VALUES (?, ?, ?, CURRENT_TIMESTAMP, ?)
     ON CONFLICT(slug) DO UPDATE SET
       defeated = excluded.defeated,
       defeated_by = excluded.defeated_by,
       defeated_at = CURRENT_TIMESTAMP,
       note = excluded.note`,
    [key, now ? 1 : 0, user.id, now && note ? note : null],
  );

  const line = now
    ? `${user.display_name} defeated ${boss.name}${note ? `: ${note}` : ""}`
    : `${user.display_name} marked ${boss.name} as alive again`;
  await logActivity(user.id, line);
  after(() =>
    notifyDiscord(
      now
        ? `⚔️ **${safe(boss.name)}** has been defeated! Marked by ${safe(user.display_name)}.${note ? `
> ${safe(note)}` : ""}`
        : `↩️ ${safe(boss.name)} was marked alive again by ${safe(user.display_name)}.`,
    ),
  );
  updateTag("bosses");
  revalidatePath("/dashboard");
}

export async function manageMember(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("user_id"));
  const action = text(formData.get("action"), 20);
  if (!Number.isInteger(id)) return;

  if (id === admin.id && action !== "approve") return; // never lock yourself out

  const target = await queryOne<{ display_name: string }>(
    "SELECT display_name FROM users WHERE id = ?",
    [id],
  );
  if (!target) return;
  const name = target.display_name;
  let said: string | null = null;

  if (action === "approve") {
    await run("UPDATE users SET approved = 1 WHERE id = ?", [id]);
    said = `${name} was approved by ${admin.display_name}`;
  } else if (action === "remove") {
    await run("UPDATE users SET approved = 0, is_admin = 0 WHERE id = ?", [id]);
    said = `${name} was removed by ${admin.display_name}`;
  } else if (action === "make_admin") {
    await run("UPDATE users SET is_admin = 1, approved = 1 WHERE id = ?", [id]);
    said = `${name} was made admin by ${admin.display_name}`;
  } else if (action === "remove_admin") {
    await run("UPDATE users SET is_admin = 0 WHERE id = ?", [id]);
    said = `${name} is no longer admin (${admin.display_name})`;
  }
  if (said) {
    await logActivity(admin.id, said);
    if (action === "approve") {
      after(() => notifyDiscord(`✅ **${safe(name)}** joined the crew (approved by ${safe(admin.display_name)}).`));
    }
  }
  updateTag("crew");
  revalidatePath("/dashboard");
}

// ---- events ---------------------------------------------------------------

export async function createEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const title = text(formData.get("title"), 80);
  const note = text(formData.get("note"), 200);
  const when = Number(formData.get("when")); // ms since epoch, made in the browser
  if (!title) return { ok: false, message: "Give the event a name." };
  if (!Number.isFinite(when) || when < Date.now() - 3600_000) {
    return { ok: false, message: "Pick a date and time in the future." };
  }
  await run("INSERT INTO events (title, note, starts_at, created_by) VALUES (?, ?, ?, ?)", [
    title,
    note,
    Math.round(when),
    user.id,
  ]);
  await logActivity(user.id, `${user.display_name} planned "${title}"`);
  after(() =>
    notifyDiscord(
      `📅 **${safe(title)}**: <t:${Math.floor(when / 1000)}:F> (<t:${Math.floor(when / 1000)}:R>)${note ? `
> ${safe(note)}` : ""}
Say if you are coming on the Valhaven dashboard.`,
    ),
  );
  revalidatePath("/dashboard");
  return { ok: true, message: "Event added." };
}

export async function deleteEvent(formData: FormData) {
  const user = await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  const ev = await queryOne<{ title: string }>("SELECT title FROM events WHERE id = ?", [id]);
  if (!ev) return;
  await run("DELETE FROM events WHERE id = ?", [id]);
  await logActivity(user.id, `${user.display_name} cancelled "${ev.title}"`);
  revalidatePath("/dashboard");
}

export async function rsvp(formData: FormData) {
  const user = await requireMember();
  const id = Number(formData.get("id"));
  const status = text(formData.get("status"), 10);
  if (!Number.isInteger(id) || !["yes", "maybe", "no"].includes(status)) return;
  const ev = await queryOne("SELECT 1 FROM events WHERE id = ?", [id]);
  if (!ev) return;
  await run(
    `INSERT INTO event_rsvp (event_id, user_id, status) VALUES (?, ?, ?)
     ON CONFLICT(event_id, user_id) DO UPDATE SET status = excluded.status`,
    [id, user.id, status],
  );
  revalidatePath("/dashboard");
}
