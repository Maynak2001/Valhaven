import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

// Step 1: send the visitor to Discord's consent screen.
export function GET(req: NextRequest) {
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId) {
    return new NextResponse("DISCORD_CLIENT_ID is not set (see .env.local).", {
      status: 500,
    });
  }
  const origin = process.env.APP_URL ?? req.nextUrl.origin;
  const state = crypto.randomBytes(16).toString("hex");

  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "identify");
  url.searchParams.set("redirect_uri", `${origin}/api/auth/discord/callback`);
  url.searchParams.set("state", state);

  const res = NextResponse.redirect(url);
  res.cookies.set("vh_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return res;
}
