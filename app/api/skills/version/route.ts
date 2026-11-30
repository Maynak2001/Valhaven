import { getCurrentUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";

// A tiny "did anything change?" check for the live Skills pages. Crew only.
// It returns the time of the newest sync, so the page only reloads its data
// when someone's skills really changed.
export async function GET() {
  const user = await getCurrentUser();
  if (!user?.approved) return new Response("Unauthorized", { status: 401 });
  const row = await queryOne<{ v: number | null; n: number }>(
    "SELECT MAX(updated) AS v, COUNT(*) AS n FROM characters",
  );
  return Response.json(
    { v: Number(row?.v ?? 0), n: Number(row?.n ?? 0) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
