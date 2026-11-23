import type { UserRow } from "@/lib/db";

// A player's round picture, or their first letter when they have none.
export default function Avatar({
  user,
  size = "h-12 w-12 text-xl",
  square,
}: {
  user: Pick<UserRow, "id" | "display_name" | "image_updated">;
  size?: string;
  square?: boolean; // the parent already clips it to a circle
}) {
  const shape = square ? "" : "rounded-full ring-1 ring-white/20";
  return user.image_updated ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/crew-image/${user.id}?v=${user.image_updated}`}
      alt=""
      className={`${size} shrink-0 object-cover ${shape}`}
    />
  ) : (
    <span
      className={`${size} font-display flex shrink-0 items-center justify-center bg-[#1b2a2f] text-paper ${square ? "" : "rounded-full ring-1 ring-white/15"}`}
      aria-hidden="true"
    >
      {user.display_name.trim()[0]?.toUpperCase()}
    </span>
  );
}
