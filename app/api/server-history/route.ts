import { getCurrentUser } from "@/lib/auth";
import { loadSamples } from "@/lib/server-samples";
import { getServerStatus } from "@/lib/server-status";

// Feeds the live uptime chart on the dashboard. Crew only.
// ?since=<ms> returns just the samples that are newer than that.
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user?.approved) return new Response("Unauthorized", { status: 401 });

  // Looking at the server records a sample when one is due (at most every 4 minutes).
  try {
    await getServerStatus();
  } catch {}

  const since = Number(new URL(req.url).searchParams.get("since")) || 0;
  return Response.json(await loadSamples(since), { headers: { "Cache-Control": "no-store" } });
}
