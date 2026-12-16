import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import AnnouncementBanner from "@/components/dashboard/AnnouncementBanner";
import Avatar from "@/components/dashboard/Avatar";
import Badge from "@/components/dashboard/Badge";
import ProfileEditor from "@/components/dashboard/ProfileEditor";
import ProfileHeader from "@/components/dashboard/ProfileHeader";
import SectionTitle from "@/components/dashboard/SectionTitle";
import ServerStatus from "@/components/dashboard/ServerStatus";
import LocalTime from "@/components/LocalTime";
import { getAnnouncement } from "@/lib/announcement";
import { requireMember } from "@/lib/auth";
import { upcomingEvents } from "@/lib/dashboard-data";
import { query, queryOne } from "@/lib/db";
import { getRibbon } from "@/lib/ribbons";
import { bosses } from "@/lib/site";

export const metadata = { title: "Overview" };

// The first page: who you are, how the server is, and a peek at what is coming.
export default async function Overview() {
  const user = await requireMember();
  const [announcement, defeated, events, polls, activity, waiting, members] = await Promise.all([
    getAnnouncement(),
    queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM bosses WHERE defeated = 1"),
    upcomingEvents(),
    queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM polls WHERE closed = 0"),
    query<{ id: number; at: number; text: string }>(
      "SELECT id, at, text FROM activity ORDER BY id DESC LIMIT 5",
    ),
    user.is_admin
      ? queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE approved = 0")
      : Promise.resolve(undefined),
    user.is_admin
      ? queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE approved = 1")
      : Promise.resolve(undefined),
  ]);
  const defeatedCount = Number(defeated?.n ?? 0);
  const pending = Number(waiting?.n ?? 0);
  const photoUrl = user.image_updated ? `/api/crew-image/${user.id}?v=${user.image_updated}` : null;
  const ribbon = getRibbon(user.ribbon);

  return (
    <div className="space-y-14">
      <AnnouncementBanner announcement={announcement} isAdmin={!!user.is_admin} />

      {/* HEADER (with the edit dialog) */}
      <ProfileHeader
        ribbon={ribbon.id}
        dark={ribbon.dark}
        avatar={<Avatar user={user} size="h-full w-full text-6xl" square />}
        info={
          <>
            <span className="font-display text-[max(0.45rem,1.5cqw)] tracking-[0.3em] opacity-80">
              Crew dashboard
            </span>
            <h1 className="font-display mt-[0.6cqw] truncate text-[6.1cqw] font-normal leading-none tracking-[0.02em]">
              {user.display_name}
            </h1>
            <div className="mt-[1.2cqw] flex items-center gap-[1.5cqw] text-[max(0.6rem,1.75cqw)]">
              <Badge tone={user.is_admin ? "red" : "grey"}>{user.is_admin ? "Admin" : "Member"}</Badge>
              <span className="truncate opacity-90">{user.role_title}</span>
            </div>
          </>
        }
        mobileInfo={
          <>
            <h1 className="font-display break-words text-3xl font-normal leading-tight tracking-[0.03em] text-paper">
              {user.display_name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ash/80">
              <Badge tone={user.is_admin ? "red" : "grey"}>{user.is_admin ? "Admin" : "Member"}</Badge>
              <span>{user.role_title}</span>
            </div>
          </>
        }
        actions={
          <>
            <Link href="/" className="btn-grey btn-sm">
              View site
            </Link>
            <form action={logout}>
              <button className="btn-ghost btn-sm">Log out</button>
            </form>
          </>
        }
      >
        <ProfileEditor
          name={user.display_name}
          role={user.role_title}
          note={user.note}
          biome={user.fav_biome ?? ""}
          playstyle={user.playstyle ?? ""}
          hours={user.hours}
          baseName={user.base_name ?? ""}
          basePhotoUrl={user.base_image_updated ? `/api/base-image/${user.id}?v=${user.base_image_updated}` : null}
          isAdmin={!!user.is_admin}
          ribbon={ribbon.id}
          photoUrl={photoUrl}
          discordPhoto={!!user.discord_avatar}
        />
      </ProfileHeader>

      <div className="space-y-3">
        <Suspense fallback={null}>
          <ServerStatus />
        </Suspense>
        <Link href="/dashboard/server" className="inline-block text-sm text-ash/70 transition hover:text-paper">
          Server history and uptime &rarr;
        </Link>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Link
          href="/dashboard/progress"
          className="panel col-span-2 border-t-2 border-t-red-bright p-5 transition hover:border-paper/40 sm:col-span-1 sm:p-6"
        >
          <p className="text-xs uppercase tracking-[0.25em] text-ash/60">Bosses defeated</p>
          <p className="font-display mt-2 text-4xl text-paper">
            {defeatedCount}
            <span className="text-2xl text-ash/50"> / {bosses.length}</span>
          </p>
          <div className="mt-4 h-1.5 bg-white/10">
            <div className="h-full bg-red-bright" style={{ width: `${(defeatedCount / bosses.length) * 100}%` }} />
          </div>
        </Link>
        <Link
          href={user.is_admin ? "/dashboard/members" : "/dashboard/crew"}
          className="panel border-t-2 border-t-paper/30 p-5 transition hover:border-paper/40 sm:p-6"
        >
          <p className="text-xs uppercase tracking-[0.25em] text-ash/60">
            {user.is_admin ? "Crew members" : "Your role"}
          </p>
          <p className="font-display mt-2 text-4xl text-paper">
            {user.is_admin ? Number(members?.n ?? 0) : user.role_title}
          </p>
        </Link>
        <Link
          href={user.is_admin ? "/dashboard/members" : "/dashboard"}
          className={`panel border-t-2 p-5 transition hover:border-paper/40 sm:p-6 ${user.is_admin && pending > 0 ? "border-t-amber-400" : "border-t-paper/30"}`}
        >
          <p className="text-xs uppercase tracking-[0.25em] text-ash/60">
            {user.is_admin ? "Waiting for approval" : "Your photo"}
          </p>
          <p className="font-display mt-2 text-4xl text-paper">
            {user.is_admin ? pending : photoUrl ? "Added" : "Missing"}
          </p>
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* NEXT EVENTS */}
        <section>
          <SectionTitle>Coming up</SectionTitle>
          {events.length === 0 ? (
            <p className="panel p-5 text-sm text-ash/60">No raid or build planned yet.</p>
          ) : (
            <ul className="panel divide-y divide-white/10">
              {events.slice(0, 3).map((e) => (
                <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 text-sm">
                  <span className="text-paper">{e.title}</span>
                  <span className="text-red-bright">
                    <LocalTime ms={Number(e.starts_at)} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/dashboard/events" className="mt-3 inline-block text-sm text-ash/70 transition hover:text-paper">
            All events and who is coming &rarr;
          </Link>
          {Number(polls?.n ?? 0) > 0 && (
            <p className="mt-4 text-sm text-ash/80">
              {Number(polls?.n)} {Number(polls?.n) === 1 ? "poll is" : "polls are"} open.{" "}
              <Link href="/dashboard/events" className="text-paper underline underline-offset-4 hover:text-red-bright">
                Vote now
              </Link>
            </p>
          )}
        </section>

        {/* LATEST ACTIVITY */}
        <section>
          <SectionTitle>Latest</SectionTitle>
          <ActivityFeed rows={activity.map((a) => ({ ...a, at: Number(a.at) }))} />
          <Link href="/dashboard/activity" className="mt-3 inline-block text-sm text-ash/70 transition hover:text-paper">
            More activity &rarr;
          </Link>
        </section>
      </div>
    </div>
  );
}
