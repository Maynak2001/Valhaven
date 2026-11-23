import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { sampleServerNow } from "@/lib/server-status";

// Called every few minutes by the GitHub Action in .github/workflows, so the
// uptime chart has data even when nobody has the dashboard open.
// Needs the CRON_SECRET environment variable; the caller sends it as a Bearer token.
export async function GET(req: Request) {
  await connection(); // always run for real, never prerender at build time
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response("Not set up", { status: 404 });

  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const s = await sampleServerNow();
  return Response.json(
    typeof s === "object" ? { ok: true, online: s.online, players: s.online ? s.players : 0 } : { ok: false, status: s },
  );
}
