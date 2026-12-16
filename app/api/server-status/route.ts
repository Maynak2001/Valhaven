import { getServerStatus } from "@/lib/server-status";

// Public and small on purpose: only "is it up" and "how many are on", never
// names. Feeds the badge in the navbar. getServerStatus is cached for a minute,
// so many visitors still mean one look at the game host.
export async function GET() {
  let body: { state: "online" | "offline" | "unknown"; players?: number } = { state: "unknown" };
  try {
    const s = await getServerStatus();
    if (typeof s === "object") {
      body = s.online ? { state: "online", players: s.players } : { state: "offline" };
    }
  } catch {}
  return Response.json(body, {
    headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" },
  });
}
