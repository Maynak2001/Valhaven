import "server-only";
import { createClient, type InArgs } from "@libsql/client";

// Turso in production (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN), and a plain
// local file (data/valhaven.db) when those are not set, so dev needs no setup.
const g = globalThis as unknown as {
  __valhavenDb?: ReturnType<typeof createClient>;
  __valhavenReady?: Record<number, Promise<unknown>>;
};

const client = (g.__valhavenDb ??= createClient({
  // `||` not `??`: an empty line in .env.local gives "" which must also fall back.
  url: process.env.TURSO_DATABASE_URL || "file:data/valhaven.db",
  authToken: process.env.TURSO_AUTH_TOKEN || undefined,
}));

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    discord_id   TEXT NOT NULL UNIQUE,
    username     TEXT NOT NULL,
    display_name TEXT NOT NULL,
    role_title   TEXT NOT NULL DEFAULT 'Crew',
    note         TEXT NOT NULL DEFAULT '',
    is_admin     INTEGER NOT NULL DEFAULT 0,
    approved     INTEGER NOT NULL DEFAULT 0,
    created_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS characters (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name    TEXT NOT NULL,
    skills  TEXT NOT NULL, -- JSON: [{ "type": 7, "level": 12.3 }, ...]
    updated INTEGER NOT NULL,
    PRIMARY KEY (user_id, name)
  );
  CREATE TABLE IF NOT EXISTS screenshots (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    caption    TEXT NOT NULL DEFAULT '',
    image      BLOB NOT NULL, -- JPEG, already shrunk by the browser
    created_at INTEGER NOT NULL -- ms since epoch
  );
  CREATE TABLE IF NOT EXISTS screenshot_likes (
    screenshot_id INTEGER NOT NULL REFERENCES screenshots(id) ON DELETE CASCADE,
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (screenshot_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS world_maps (
    user_id  INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    world    TEXT NOT NULL,   -- the world id this map belongs to
    explored BLOB NOT NULL,   -- gzip of a 2048x2048 bit mask (524288 bytes), 1 = explored
    pins     TEXT NOT NULL,   -- JSON: [{ n, x, z, t }]
    updated  INTEGER NOT NULL -- ms since epoch
  );
  CREATE TABLE IF NOT EXISTS achievements (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key     TEXT NOT NULL,
    at      INTEGER NOT NULL, -- ms since epoch
    PRIMARY KEY (user_id, key)
  );
  CREATE TABLE IF NOT EXISTS server_samples (
    at      INTEGER PRIMARY KEY, -- ms since epoch
    up      INTEGER NOT NULL,    -- 1 online, 0 offline
    players INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS polls (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    question   TEXT NOT NULL,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at INTEGER NOT NULL,
    closed     INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS poll_options (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    text    TEXT NOT NULL,
    pos     INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS poll_votes (
    poll_id   INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    option_id INTEGER NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
    PRIMARY KEY (poll_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS kv (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activity (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    at      INTEGER NOT NULL, -- ms since epoch
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    text    TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS events (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    note       TEXT NOT NULL DEFAULT '',
    starts_at  INTEGER NOT NULL, -- ms since epoch
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
  );
  CREATE TABLE IF NOT EXISTS event_rsvp (
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status   TEXT NOT NULL, -- yes | maybe | no
    PRIMARY KEY (event_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS bosses (
    slug        TEXT PRIMARY KEY,
    defeated    INTEGER NOT NULL DEFAULT 0,
    defeated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    defeated_at TEXT
  );
`;

// Columns added after the first version. Added in place so an existing
// database (local file or Turso) upgrades itself on the next request.
async function migrate() {
  await client.executeMultiple(SCHEMA);
  const cols = await client.execute("PRAGMA table_info(users)");
  const have = new Set(cols.rows.map((r) => String(r.name)));
  if (!have.has("image")) await client.execute("ALTER TABLE users ADD COLUMN image BLOB");
  if (!have.has("image_updated")) {
    await client.execute("ALTER TABLE users ADD COLUMN image_updated INTEGER");
  }
  if (!have.has("ribbon")) await client.execute("ALTER TABLE users ADD COLUMN ribbon TEXT");
  // Skills sent by the sync program. Token is stored only as a SHA-256 hash.
  for (const [name, type] of [
    ["sync_token_hash", "TEXT"],
    ["main_character", "TEXT"], // which character the dashboard shows for this user
    ["discord_avatar", "TEXT"], // Discord avatar hash, from the last login
    ["photo_discord", "INTEGER"], // 1 when the current photo came from Discord
    ["steam_id", "TEXT"], // 17 digit Steam id, to show Valheim achievements
    ["steam_verified", "INTEGER"], // 1 when Steam itself confirmed it (sign in through Steam)
    ["fav_biome", "TEXT"], // one of lib/profile-extras.ts BIOMES
    ["playstyle", "TEXT"], // one of lib/profile-extras.ts PLAYSTYLES
    ["hours", "INTEGER"], // hours played, typed by the player (Steam wins when linked)
    ["base_name", "TEXT"], // name of their base
    ["base_image", "BLOB"], // picture of the base
    ["base_image_updated", "INTEGER"],
  ] as const) {
    if (!have.has(name)) await client.execute(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
  }
  const shotCols = await client.execute("PRAGMA table_info(screenshots)");
  if (!shotCols.rows.some((r) => String(r.name) === "tag")) {
    await client.execute("ALTER TABLE screenshots ADD COLUMN tag TEXT NOT NULL DEFAULT ''");
  }
  if (!shotCols.rows.some((r) => String(r.name) === "thumb")) {
    await client.execute("ALTER TABLE screenshots ADD COLUMN thumb BLOB"); // small copy for the grid
  }
  const bossCols = await client.execute("PRAGMA table_info(bosses)");
  if (!bossCols.rows.some((r) => String(r.name) === "note")) {
    await client.execute("ALTER TABLE bosses ADD COLUMN note TEXT");
  }
}

// Bump this when migrate() changes. The flag lives on globalThis and survives
// hot reloads, so without a new number a running dev server would skip the
// new migration.
const MIGRATION_VERSION = 15;

function ready() {
  const done = (g.__valhavenReady ??= {});
  return (done[MIGRATION_VERSION] ??= migrate());
}

/** User columns without the image blob, so ordinary queries stay small. */
export const USER_COLS =
  "id, discord_id, username, display_name, role_title, note, is_admin, approved, created_at, image_updated, ribbon, main_character, discord_avatar, photo_discord, CASE WHEN steam_verified = 1 THEN steam_id END AS steam_id, fav_biome, playstyle, hours, base_name, base_image_updated";

/** All rows of a query. */
export async function query<T>(sql: string, args: InArgs = []): Promise<T[]> {
  await ready();
  const res = await client.execute({ sql, args });
  return res.rows as unknown as T[];
}

/** First row of a query, or undefined. */
export async function queryOne<T>(
  sql: string,
  args: InArgs = [],
): Promise<T | undefined> {
  return (await query<T>(sql, args))[0];
}

/** INSERT / UPDATE / DELETE. */
export async function run(sql: string, args: InArgs = []) {
  await ready();
  await client.execute({ sql, args });
}

export type UserRow = {
  id: number;
  discord_id: string;
  username: string;
  display_name: string;
  role_title: string;
  note: string;
  is_admin: number;
  approved: number;
  created_at: string;
  image_updated: number | null; // set when the user has a photo
  ribbon: string | null; // dashboard ribbon colour, see lib/ribbons.ts
  main_character: string | null; // chosen by the player, see lib/skills.ts
  discord_avatar: string | null; // Discord avatar hash
  photo_discord: number | null; // 1 when the photo was taken from Discord
  steam_id: string | null; // only set when Steam confirmed it (never a typed-in id)
  fav_biome: string | null;
  playstyle: string | null;
  hours: number | null;
  base_name: string | null;
  base_image_updated: number | null; // set when the user has a base picture
};
