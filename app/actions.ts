"use server";

import { cookies } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { slug } from "@/lib/assets";
import { requireAdmin, requireMember } from "@/lib/auth";
import { RIBBONS } from "@/lib/ribbons";
import { logActivity } from "@/lib/activity";
import { fetchDiscordPhoto } from "@/lib/discord-avatar";
import { notifyDiscord, safe } from "@/lib/discord";
import { queryOne, run } from "@/lib/db";
import { newSyncToken } from "@/lib/sync-token";
import { SESSION_COOKIE } from "@/lib/session";
import { bosses } from "@/lib/site";
import { isShotTag } from "@/lib/screenshot-tags";
import { BIOMES, PLAYSTYLES, pick } from "@/lib/profile-extras";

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
  const biome = pick(BIOMES, text(formData.get("fav_biome"), 20)) || null;
  const style = pick(PLAYSTYLES, text(formData.get("playstyle"), 20)) || null;
  const hoursRaw = text(formData.get("hours"), 6);
  const hours = hoursRaw && Number.isFinite(Number(hoursRaw)) ? Math.min(99999, Math.max(0, Math.round(Number(hoursRaw)))) : null;
  const baseName = text(formData.get("base_name"), 40) || null;
  await run(
    "UPDATE users SET display_name = ?, role_title = ?, note = ?, fav_biome = ?, playstyle = ?, hours = ?, base_name = ? WHERE id = ?",
    [name, role, note, biome, style, hours, baseName, user.id],
  );
  updateTag("crew");
  revalidatePath("/dashboard", "layout");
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
  await run("UPDATE users SET image = ?, image_updated = ?, photo_discord = 0 WHERE id = ?", [
    bytes,
    Date.now(),
    user.id,
  ]);
  updateTag("crew");
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Photo updated." };
}

export async function removePhoto() {
  const user = await requireMember();
  await run("UPDATE users SET image = NULL, image_updated = NULL, photo_discord = 0 WHERE id = ?", [
    user.id,
  ]);
  updateTag("crew");
  revalidatePath("/dashboard", "layout");
}

// Picture of the player's base, shown on their profile.
export async function uploadBasePhoto(_prev: FormState, formData: FormData): Promise<FormState> {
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
  await run("UPDATE users SET base_image = ?, base_image_updated = ? WHERE id = ?", [bytes, Date.now(), user.id]);
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/crew/${user.id}`);
  return { ok: true, message: "Base picture updated." };
}

export async function removeBasePhoto() {
  const user = await requireMember();
  await run("UPDATE users SET base_image = NULL, base_image_updated = NULL WHERE id = ?", [user.id]);
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/crew/${user.id}`);
}

// Takes the photo from the player's Discord profile again.
export async function takeDiscordPhoto(): Promise<FormState> {
  const user = await requireMember();
  const bytes = await fetchDiscordPhoto(user.discord_id, user.discord_avatar);
  if (!bytes) {
    return {
      ok: false,
      message: user.discord_avatar
        ? "Could not get your Discord photo right now. Try again in a minute."
        : "Your Discord account has no profile picture. Log out and in again after setting one.",
    };
  }
  await run("UPDATE users SET image = ?, image_updated = ?, photo_discord = 1 WHERE id = ?", [
    bytes,
    Date.now(),
    user.id,
  ]);
  updateTag("crew");
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Now using your Discord photo." };
}

export async function setRibbon(formData: FormData) {
  const user = await requireMember();
  const id = text(formData.get("ribbon"), 20);
  if (!RIBBONS.some((r) => r.id === id)) return; // only known ribbons
  await run("UPDATE users SET ribbon = ? WHERE id = ?", [id, user.id]);
  revalidatePath("/dashboard", "layout");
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
  revalidatePath("/dashboard", "layout");
}

// Turns the sync off: the token stops working (the program then stops itself)
// and the synced skills are deleted.
export async function disconnectSync() {
  const user = await requireMember();
  await run("UPDATE users SET sync_token_hash = NULL, main_character = NULL WHERE id = ?", [
    user.id,
  ]);
  await run("DELETE FROM characters WHERE user_id = ?", [user.id]);
  revalidatePath("/dashboard", "layout");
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
  revalidatePath("/dashboard", "layout");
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
  revalidatePath("/dashboard", "layout");
}

// ---- events ---------------------------------------------------------------

export async function createEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const title = text(formData.get("title"), 80);
  const note = text(formData.get("note"), 1500).replace(/\r\n/g, "\n");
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
${note.split("\n").map((l) => `> ${safe(l)}`).join("\n")}` : ""}
Say if you are coming on the Valhaven dashboard.`,
    ),
  );
  revalidatePath("/dashboard", "layout");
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
  revalidatePath("/dashboard", "layout");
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
  revalidatePath("/dashboard", "layout");
}

// ---- screenshots ----

const MAX_SHOT_BYTES = 900_000; // the browser shrinks the picture before sending
const MAX_SHOTS_PER_PLAYER = 40;

// The small copy made by the browser for the grid. Optional; anything that is
// not a small JPEG is simply ignored (the grid then uses the big picture).
const MAX_THUMB_BYTES = 150_000;
async function readThumb(v: FormDataEntryValue | null): Promise<Uint8Array | null> {
  if (!(v instanceof File) || v.size === 0 || v.size > MAX_THUMB_BYTES) return null;
  const b = new Uint8Array(await v.arrayBuffer());
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? b : null;
}

// Fills in the small copy for an older picture that has none yet. Only when it
// is missing, so nobody can swap an existing one.
export async function saveThumb(id: number, formData: FormData): Promise<boolean> {
  await requireMember();
  if (!Number.isInteger(id)) return false;
  const thumb = await readThumb(formData.get("thumb"));
  if (!thumb) return false;
  await run("UPDATE screenshots SET thumb = ? WHERE id = ? AND thumb IS NULL", [thumb, id]);
  return true;
}

export async function addScreenshot(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireMember();
  const file = formData.get("photo");
  const caption = text(formData.get("caption"), 120);
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Choose a screenshot first." };
  }
  if (file.size > MAX_SHOT_BYTES) {
    return { ok: false, message: "That picture is too large." };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return { ok: false, message: "Only pictures are accepted (JPG, PNG, WebP)." };
  }
  const mine = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM screenshots WHERE user_id = ?",
    [user.id],
  );
  if ((mine?.n ?? 0) >= MAX_SHOTS_PER_PLAYER) {
    return { ok: false, message: `You can keep ${MAX_SHOTS_PER_PLAYER} screenshots. Delete an old one first.` };
  }
  const tagRaw = text(formData.get("tag"), 20);
  const tag = isShotTag(tagRaw) ? tagRaw : "";
  const thumb = await readThumb(formData.get("thumb"));
  await run(
    "INSERT INTO screenshots (user_id, caption, image, created_at, tag, thumb) VALUES (?, ?, ?, ?, ?, ?)",
    [user.id, caption, bytes, Date.now(), tag, thumb],
  );
  // When several pictures are sent one by one, only the last one logs, once.
  if (formData.get("quiet") !== "1") {
    const total = Math.min(Number(formData.get("total")) || 1, 50);
    await logActivity(
      user.id,
      total > 1 ? `${user.display_name} added ${total} screenshots` : `${user.display_name} added a screenshot`,
    );
  }
  updateTag("screenshots");
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Screenshot added." };
}

// Like or un-like. Returns the new state so the page can show it at once.
export async function toggleLike(id: number): Promise<{ liked: boolean; likes: number } | null> {
  const user = await requireMember();
  if (!Number.isInteger(id)) return null;
  const shot = await queryOne<{ id: number }>("SELECT id FROM screenshots WHERE id = ?", [id]);
  if (!shot) return null;
  const had = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM screenshot_likes WHERE screenshot_id = ? AND user_id = ?",
    [id, user.id],
  );
  if (Number(had?.n ?? 0) > 0) {
    await run("DELETE FROM screenshot_likes WHERE screenshot_id = ? AND user_id = ?", [id, user.id]);
  } else {
    await run("INSERT OR IGNORE INTO screenshot_likes (screenshot_id, user_id) VALUES (?, ?)", [id, user.id]);
  }
  const count = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM screenshot_likes WHERE screenshot_id = ?",
    [id],
  );
  updateTag("screenshots");
  return { liked: Number(had?.n ?? 0) === 0, likes: Number(count?.n ?? 0) };
}

// The player who added it, or any admin.
export async function deleteScreenshot(formData: FormData) {
  const user = await requireMember();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  const row = await queryOne<{ user_id: number | null }>(
    "SELECT user_id FROM screenshots WHERE id = ?",
    [id],
  );
  if (!row) return;
  if (row.user_id !== user.id && !user.is_admin) return;
  await run("DELETE FROM screenshots WHERE id = ?", [id]);
  updateTag("screenshots");
  revalidatePath("/dashboard", "layout");
}

// ---- announcement (admin) ----

export async function setAnnouncement(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const message = text(formData.get("text"), 500).replace(/\r\n/g, "\n");
  if (!message) return { ok: false, message: "Write the announcement first." };
  const old = await queryOne<{ value: string }>("SELECT value FROM kv WHERE key = 'announcement'");
  let same = false;
  try {
    same = !!old && (JSON.parse(old.value) as { text: string }).text === message;
  } catch {}
  await run(
    "INSERT INTO kv (key, value) VALUES ('announcement', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [JSON.stringify({ text: message, by: user.display_name, at: Date.now() })],
  );
  if (!same) {
    await logActivity(user.id, `${user.display_name} posted an announcement`);
    after(() =>
      notifyDiscord(
        `📣 **Announcement** from ${safe(user.display_name)}\n${message
          .split("\n")
          .map((l) => `> ${safe(l)}`)
          .join("\n")}`,
      ),
    );
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Posted." };
}

export async function clearAnnouncement() {
  const user = await requireAdmin();
  await run("DELETE FROM kv WHERE key = 'announcement'");
  await logActivity(user.id, `${user.display_name} removed the announcement`);
  revalidatePath("/dashboard", "layout");
}

// ---- polls ----

const MAX_OPEN_POLLS = 5;

// Admin only. Options come as one per line, 2 to 6 of them.
export async function createPoll(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const question = text(formData.get("question"), 120);
  const options = [
    ...new Set(
      String(formData.get("options") ?? "")
        .split(/\r?\n/)
        .map((l) => l.trim().slice(0, 60))
        .filter(Boolean),
    ),
  ].slice(0, 6);
  if (!question) return { ok: false, message: "Write the question." };
  if (options.length < 2) {
    return { ok: false, message: "Give at least two different options, one per line." };
  }
  const open = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM polls WHERE closed = 0");
  if ((open?.n ?? 0) >= MAX_OPEN_POLLS) {
    return { ok: false, message: `${MAX_OPEN_POLLS} polls are open already. Close one first.` };
  }
  const poll = await queryOne<{ id: number }>(
    "INSERT INTO polls (question, created_by, created_at) VALUES (?, ?, ?) RETURNING id",
    [question, user.id, Date.now()],
  );
  if (!poll) return { ok: false, message: "Could not save the poll." };
  for (const [pos, option] of options.entries()) {
    await run("INSERT INTO poll_options (poll_id, text, pos) VALUES (?, ?, ?)", [
      poll.id,
      option,
      pos,
    ]);
  }
  await logActivity(user.id, `${user.display_name} started a poll: ${question}`);
  after(() =>
    notifyDiscord(
      `🗳️ **New poll:** ${safe(question)}\n${options
        .map((o, i) => `${i + 1}. ${safe(o)}`)
        .join("\n")}\nVote on the Valhaven dashboard.`,
    ),
  );
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Poll started." };
}

// One vote per player per poll. Voting again changes it.
export async function votePoll(formData: FormData) {
  const user = await requireMember();
  const pollId = Number(formData.get("poll_id"));
  const optionId = Number(formData.get("option_id"));
  if (!Number.isInteger(pollId) || !Number.isInteger(optionId)) return;
  const ok = await queryOne(
    `SELECT 1 FROM poll_options o JOIN polls p ON p.id = o.poll_id
     WHERE o.id = ? AND p.id = ? AND p.closed = 0`,
    [optionId, pollId],
  );
  if (!ok) return;
  await run(
    `INSERT INTO poll_votes (poll_id, user_id, option_id) VALUES (?, ?, ?)
     ON CONFLICT(poll_id, user_id) DO UPDATE SET option_id = excluded.option_id`,
    [pollId, user.id, optionId],
  );
  revalidatePath("/dashboard", "layout");
}

// Close (no more votes) or open again.
export async function togglePoll(formData: FormData) {
  const user = await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  const poll = await queryOne<{ question: string; closed: number }>(
    "SELECT question, closed FROM polls WHERE id = ?",
    [id],
  );
  if (!poll) return;
  await run("UPDATE polls SET closed = ? WHERE id = ?", [poll.closed ? 0 : 1, id]);
  await logActivity(
    user.id,
    `${user.display_name} ${poll.closed ? "reopened" : "closed"} the poll: ${poll.question}`,
  );
  revalidatePath("/dashboard", "layout");
}

export async function deletePoll(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await run("DELETE FROM polls WHERE id = ?", [id]);
  revalidatePath("/dashboard", "layout");
}

// ---- Steam (Valheim achievements) ----

export async function unlinkSteam() {
  const user = await requireMember();
  await run("UPDATE users SET steam_id = NULL, steam_verified = NULL WHERE id = ?", [user.id]);
  revalidatePath("/dashboard", "layout");
}
