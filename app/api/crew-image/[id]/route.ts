import { queryOne } from "@/lib/db";

// Public: crew photos are shown on the home page. Only approved members' photos
// are served. The URL carries ?v=<timestamp>, so it is safe to cache forever.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response(null, { status: 404 });

  const row = await queryOne<{ image: ArrayBuffer | null }>(
    "SELECT image FROM users WHERE id = ? AND approved = 1",
    [id],
  );
  if (!row?.image) return new Response(null, { status: 404 });

  return new Response(row.image, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
