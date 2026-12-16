import { getCurrentUser } from "@/lib/auth";
import { loadSamples } from "@/lib/server-samples";
import { sampleServerNow } from "@/lib/server-status";

// Feeds the live uptime chart on the dashboard. Crew only.
// ?since=<ms> returns just the samples that are newer than that, plus `live`:
// a fresh look at the server right now (not stored, so it can be asked often).

type Live = { at: number; up: number; players: number } | null;
let memo: { at: number; live: Live } | null = null; // shared by everybody, so many open tabs make one check

async function liveNow(): Promise<Live> {
  const t = Date.now();
  if (memo && t - memo.at < 10_000) return memo.live;
  let live: Live = null;
  try {
    // also records a sample when one is due (at most every 4 minutes)
    const s = await sampleServerNow();
    if (typeof s === "object") live = { at: Date.now(), up: s.online ? 1 : 0, players: s.online ? s.players : 0 };
  } catch {}
  memo = { at: t, live };
  return live;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user?.approved) return new Response("Unauthorized", { status: 401 });

  const live = await liveNow();
  const since = Number(new URL(req.url).searchParams.get("since")) || 0;
  const data = await loadSamples(since);
  return Response.json({ ...data, live }, { headers: { "Cache-Control": "no-store" } });
}
