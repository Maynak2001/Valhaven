import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { logActivity } from "@/lib/activity";
import { notifyDiscord, safe } from "@/lib/discord";
import { queryOne, run } from "@/lib/db";
import { SESSION_COOKIE, cookieOptions, createSessionValue } from "@/lib/session";

// Step 2: Discord sends the visitor back here with ?code=...&state=...
export async function GET(req: NextRequest) {
  const origin = process.env.APP_URL ?? req.nextUrl.origin;
  const fail = (why: string) =>
    NextResponse.redirect(new URL(`/?login_error=${why}`, origin));

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = req.cookies.get("vh_oauth_state")?.value;
  if (!code || !state || !savedState || state !== savedState) return fail("state");

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail("config");

  const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: `${origin}/api/auth/discord/callback`,
    }),
  });
  if (!tokenRes.ok) return fail("token");
  const { access_token } = (await tokenRes.json()) as { access_token: string };

  const meRes = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!meRes.ok) return fail("profile");
  const me = (await meRes.json()) as {
    id: string;
    username: string;
    global_name?: string | null;
  };

  // The very first person to log in, or anyone listed in ADMIN_DISCORD_IDS,
  // becomes an approved admin. Everyone else waits for approval.
  const adminIds = (process.env.ADMIN_DISCORD_IDS ?? "")
    .split(",")
    .map((s) => s.trim());
  const count = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM users");
  const isFirst = (count?.n ?? 0) === 0;
  const makeAdmin = isFirst || adminIds.includes(me.id) ? 1 : 0;

  const existed = await queryOne("SELECT 1 FROM users WHERE discord_id = ?", [me.id]);

  await run(
    `INSERT INTO users (discord_id, username, display_name, is_admin, approved)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(discord_id) DO UPDATE SET
       username = excluded.username,
       is_admin = MAX(is_admin, excluded.is_admin),
       approved = MAX(approved, excluded.approved)`,
    [
      me.id,
      me.username,
      (me.global_name || me.username).slice(0, 40),
      makeAdmin,
      makeAdmin,
    ],
  );

  const user = (await queryOne<{ id: number }>(
    "SELECT id FROM users WHERE discord_id = ?",
    [me.id],
  ))!;
  if (!existed) {
    const shown = (me.global_name || me.username).slice(0, 40);
    await logActivity(user.id, makeAdmin ? `${shown} joined as admin` : `${shown} asked to join`);
    if (!makeAdmin) {
      after(() => notifyDiscord(`👋 **${safe(shown)}** asked to join. An admin can approve them on the dashboard.`));
    }
  }
  const session = createSessionValue(user.id);

  const res = NextResponse.redirect(new URL("/dashboard", origin));
  res.cookies.set(SESSION_COOKIE, session.value, cookieOptions(session.expires));
  res.cookies.delete("vh_oauth_state");
  return res;
}
