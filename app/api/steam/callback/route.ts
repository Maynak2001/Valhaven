import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { queryOne, run } from "@/lib/db";
import { verifySteamReturn } from "@/lib/steam-openid";

// Step 2: Steam sends the visitor back here. We only save the Steam id after
// Steam itself confirmed it, for the person who is signed in right now.
export async function GET(req: NextRequest) {
  const origin = process.env.APP_URL ?? req.nextUrl.origin;
  const done = (result: string) => NextResponse.redirect(`${origin}/dashboard/connection?steam=${result}#steam`);

  const user = await getCurrentUser();
  if (!user?.approved) return NextResponse.redirect(`${origin}/dashboard`);

  const id = await verifySteamReturn(req.nextUrl.searchParams, user.id);
  if (!id) return done("failed");

  const taken = await queryOne<{ id: number }>(
    "SELECT id FROM users WHERE steam_id = ? AND steam_verified = 1 AND id != ?",
    [id, user.id],
  );
  if (taken) return done("taken");

  await run("UPDATE users SET steam_id = ?, steam_verified = 1 WHERE id = ?", [id, user.id]);
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/crew/${user.id}`);
  return done("ok");
}
