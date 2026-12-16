import { queryOne } from "@/lib/db";

// Public: screenshots are shown on the home page. A picture never changes
// once it is saved, so browsers can keep it forever.
// ?s=t gives the small copy used in grids (the big picture when there is none yet).
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response(null, { status: 404 });
  const wantThumb = new URL(req.url).searchParams.get("s") === "t";

  const row = await queryOne<{ image: ArrayBuffer | null; thumb: ArrayBuffer | null }>(
    wantThumb
      ? "SELECT COALESCE(thumb, image) AS image, thumb IS NOT NULL AS thumb FROM screenshots WHERE id = ?"
      : "SELECT image FROM screenshots WHERE id = ?",
    [id],
  );
  if (!row?.image) return new Response(null, { status: 404 });

  // A big picture standing in for a missing small one must not be kept forever,
  // or browsers would never pick up the small one once it exists.
  const final = !wantThumb || Number(row.thumb) === 1;
  return new Response(row.image, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": final ? "public, max-age=31536000, immutable" : "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
