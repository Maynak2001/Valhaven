import Image from "next/image";
import { toggleBoss } from "@/app/actions";
import Badge from "@/components/dashboard/Badge";
import SectionTitle from "@/components/dashboard/SectionTitle";
import SubmitButton from "@/components/dashboard/SubmitButton";
import { firstImage, slug } from "@/lib/assets";
import { requireMember } from "@/lib/auth";
import { query } from "@/lib/db";
import { bosses } from "@/lib/site";



export default async function BossesPart() {
  const user = await requireMember();
  const bossRows = await query<{
    slug: string;
    defeated: number;
    by: string | null;
    at: string | null;
    note: string | null;
  }>(
    `SELECT b.slug, b.defeated, u.display_name AS by, b.defeated_at AS at, b.note
     FROM bosses b LEFT JOIN users u ON u.id = b.defeated_by`,
  );
  const state = new Map(bossRows.map((r) => [r.slug, r]));
  const isDone = (name: string, fallback: boolean) =>
    state.has(slug(name)) ? !!state.get(slug(name))!.defeated : fallback;
  const defeatedCount = bosses.filter((b) => isDone(b.name, b.defeated)).length;

  return (
    <section>
      <SectionTitle
        hint={
          user.is_admin
            ? "Only admins can update this. Changes show on the site straight away."
            : "Only admins can update this."
        }
      >
        Boss progress
      </SectionTitle>
      <p className="mb-6 text-sm text-ash/70">
        <span className="font-display text-xl text-paper">{defeatedCount}</span> of {bosses.length} defeated
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {bosses.map((b) => {
          const key = slug(b.name);
          const row = state.get(key);
          const done = isDone(b.name, b.defeated);
          const img = firstImage(`bosses/${key}`);
          return (
            <li
              key={key}
              className={`panel flex flex-col overflow-hidden border-b-2 transition hover:-translate-y-1 ${done ? "border-b-emerald-500/70" : "border-b-red/60"}`}
            >
              <div className="relative h-24 bg-gradient-to-br sm:h-36 from-[#2d2214] via-[#140e08] to-black">
                {img && (
                  <Image
                    src={img}
                    alt=""
                    fill
                    sizes="260px"
                    className={`object-cover ${done ? "" : "grayscale"}`}
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0e0a06] to-transparent" />
                <span className="absolute right-2 top-2">
                  <Badge tone={done ? "green" : "red"}>{done ? "Defeated" : "Alive"}</Badge>
                </span>
              </div>
              <div className="flex flex-1 flex-col p-3 sm:p-4">
                <p className="font-display text-lg text-paper">{b.name}</p>
                <p className="text-xs uppercase tracking-[0.2em] text-ash/50">{b.biome}</p>
                <p className="mt-2 min-h-5 flex-1 text-xs text-ash/60">
                  {done && row?.by ? `Marked by ${row.by}${row.at ? ` on ${row.at.slice(0, 10)}` : ""}` : ""}
                  {done && row?.note && (
                    <span className="mt-1 block break-words italic text-ash/80">&ldquo;{row.note}&rdquo;</span>
                  )}
                </p>
                {user.is_admin && (
                  <form action={toggleBoss} className="mt-3">
                    <input type="hidden" name="slug" value={key} />
                    {!done && (
                      <input
                        name="note"
                        maxLength={120}
                        placeholder="Note (optional)"
                        aria-label={`Note for ${b.name}`}
                        className="mb-2 w-full border border-paper/20 bg-black/50 px-2 py-1.5 text-xs text-paper outline-none focus:border-red-bright"
                      />
                    )}
                    <SubmitButton
                      className={`${done ? "btn-grey" : "btn-red"} btn-sm w-full justify-center`}
                      pendingText="..."
                    >
                      {done ? "Mark alive" : "Mark defeated"}
                    </SubmitButton>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
