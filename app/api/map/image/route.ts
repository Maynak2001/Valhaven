import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { MASK_BYTES, crewToPng, maskToPng, unpackMask, worldUid } from "@/lib/world-map";

// The explored area of the crew as one picture. Crew only.
//   (default)    the fog: dark where nobody has been
//   ?mode=crew   the same area tinted with each member's own colour
// ?v=<last update> in the address lets the browser keep it.
export async function GET(req: NextRequest) {
  const viewer = await getCurrentUser();
  if (!viewer?.approved) return new Response(null, { status: 401 });

  // same filter and order as the map page, so the colours match its list
  const rows = await query<{ explored: ArrayBuffer }>(
    `SELECT m.explored FROM world_maps m JOIN users u ON u.id = m.user_id
     WHERE m.world = ? AND u.approved = 1 ORDER BY m.user_id`,
    [worldUid() ?? ""],
  );
  const masks = rows.map((r) => unpackMask(r.explored)).filter((m): m is Uint8Array => !!m);

  let png: Buffer;
  if (req.nextUrl.searchParams.get("mode") === "crew") {
    png = crewToPng(masks);
  } else {
    const all = new Uint8Array(MASK_BYTES);
    for (const m of masks) for (let i = 0; i < MASK_BYTES; i++) all[i] |= m[i];
    png = maskToPng(all);
  }
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
