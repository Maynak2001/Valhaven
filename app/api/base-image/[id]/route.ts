import { getCurrentUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";

// A player's base picture. Shown on crew profiles, which only members can open,
// so this is members only too. The URL carries ?v=<timestamp>, so browsers can
// keep it (privately) for good.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const viewer = await getCurrentUser();
  if (!viewer?.approved) return new Response(null, { status: 401 });

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response(null, { status: 404 });

  const row = await queryOne<{ base_image: ArrayBuffer | null }>(
    "SELECT base_image FROM users WHERE id = ? AND approved = 1",
    [id],
  );
  if (!row?.base_image) return new Response(null, { status: 404 });

  return new Response(row.base_image, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
