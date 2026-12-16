import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { steamLoginUrl } from "@/lib/steam-openid";

// Step 1: send a signed-in crew member to Steam to prove which account is theirs.
export async function GET(req: NextRequest) {
  const origin = process.env.APP_URL ?? req.nextUrl.origin;
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(`${origin}/api/auth/discord`);
  if (!user.approved) return NextResponse.redirect(`${origin}/dashboard`);
  return NextResponse.redirect(steamLoginUrl(origin, user.id));
}
