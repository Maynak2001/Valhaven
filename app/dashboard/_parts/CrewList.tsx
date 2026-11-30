import Link from "next/link";
import Avatar from "@/components/dashboard/Avatar";
import SectionTitle from "@/components/dashboard/SectionTitle";
import { requireMember } from "@/lib/auth";
import { query, USER_COLS, type UserRow } from "@/lib/db";



export default async function CrewPart() {
  const user = await requireMember();
  const crew = await query<UserRow>(
    `SELECT ${USER_COLS} FROM users WHERE approved = 1 ORDER BY is_admin DESC, id`,
  );
  return (
    <section>
      <SectionTitle hint="Tap someone to see what they are up to.">The crew</SectionTitle>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {crew.map((c) => (
          <li key={c.id}>
            <Link href={`/crew/${c.id}`} className="panel flex items-center gap-4 p-4 transition hover:border-paper/40">
              <Avatar user={c} size="h-12 w-12 text-xl" />
              <div className="min-w-0">
                <p className="font-display truncate text-lg text-paper">
                  {c.display_name}
                  {c.id === user.id && <span className="ml-2 text-xs text-red-bright">(you)</span>}
                </p>
                <p className="truncate text-xs text-ash/60">
                  {c.is_admin ? "Admin · " : ""}
                  {c.role_title}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
