import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import AchievementsPanel from "@/components/dashboard/AchievementsPanel";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import Avatar from "@/components/dashboard/Avatar";
import Badge from "@/components/dashboard/Badge";
import RibbonCard from "@/components/dashboard/RibbonCard";
import SectionTitle from "@/components/dashboard/SectionTitle";
import LiveRefresh from "@/components/dashboard/LiveRefresh";
import SkillsPanel from "@/components/dashboard/SkillsPanel";
import SteamAchievements from "@/components/dashboard/SteamAchievements";
import LocalTime from "@/components/LocalTime";
import ScreenshotGallery from "@/components/ScreenshotGallery";
import { slug } from "@/lib/assets";
import { getCurrentUser } from "@/lib/auth";
import { getScreenshots } from "@/lib/data";
import { query, queryOne, USER_COLS, type UserRow } from "@/lib/db";
import { loadBadges } from "@/lib/player-badges";
import { getRibbon } from "@/lib/ribbons";
import { getSteamHours } from "@/lib/steam";
import { SKILL_NAMES, parseSkills } from "@/lib/skills";
import { bosses } from "@/lib/site";

export const metadata = { title: "Crew profile" };

export default function CrewProfilePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="min-h-screen flex-1 bg-[radial-gradient(ellipse_at_50%_0%,#241a10,#000_70%)] px-6 pb-24 pt-32">
      <div className="mx-auto max-w-5xl">
        <Suspense fallback={<div className="h-64 animate-pulse bg-white/5" aria-hidden="true" />}>
          <Profile params={params} />
        </Suspense>
      </div>
    </main>
  );
}

// Upcoming events (or ones that started a few hours ago) this player is going to.
// Kept outside the component because it reads the clock.
function plannedEvents(userId: number) {
  return query<{ id: number; title: string; starts_at: number; status: string }>(
    `SELECT e.id, e.title, e.starts_at, r.status
     FROM event_rsvp r JOIN events e ON e.id = r.event_id
     WHERE r.user_id = ? AND r.status IN ('yes', 'maybe') AND e.starts_at > ?
     ORDER BY e.starts_at`,
    [userId, Date.now() - 3 * 3600_000],
  );
}

const total = (skills: { type: number; level: number }[]) =>
  skills.reduce((n, s) => n + (SKILL_NAMES[s.type] || s.level >= 1 ? Math.floor(s.level) : 0), 0);

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await getCurrentUser();
  if (!viewer) redirect("/api/auth/discord");
  if (!viewer.approved) redirect("/dashboard");

  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const who = await queryOne<UserRow>(`SELECT ${USER_COLS} FROM users WHERE id = ? AND approved = 1`, [id]);
  if (!who) notFound();

  const allChars = await query<{ user_id: number; name: string; skills: string; updated: number }>(
    "SELECT user_id, name, skills, updated FROM characters ORDER BY updated DESC",
  );
  const people = await query<{ id: number; main_character: string | null }>(
    "SELECT id, main_character FROM users WHERE approved = 1 AND id IN (SELECT user_id FROM characters)",
  );
  // The character each player shows: the one they picked, else the newest.
  const shownOf = (uid: number, main: string | null) => {
    const mine = allChars.filter((c) => c.user_id === uid);
    return { shown: mine.find((c) => c.name === main) ?? mine[0], count: mine.length };
  };
  const ranking = people
    .map((p) => ({ id: p.id, total: total(parseSkills(shownOf(p.id, p.main_character).shown.skills)) }))
    .sort((a, b) => b.total - a.total);
  const rank = ranking.findIndex((r) => r.id === id) + 1; // 0 when they have not synced

  const { shown, count } = shownOf(id, who.main_character);
  const skills = shown ? parseSkills(shown.skills) : [];

  const [marked, mine, activity, going, badges, steamHours] = await Promise.all([
    query<{ slug: string; at: string | null; note: string | null }>(
      "SELECT slug, defeated_at AS at, note FROM bosses WHERE defeated_by = ? AND defeated = 1",
      [id],
    ),
    getScreenshots(),
    query<{ id: number; at: number; text: string }>(
      "SELECT id, at, text FROM activity WHERE user_id = ? ORDER BY id DESC LIMIT 10",
      [id],
    ),
    plannedEvents(id),
    loadBadges(who, Object.fromEntries(skills.map((s) => [s.type, s.level])), !!shown, false),
    who.steam_id ? getSteamHours(who.steam_id) : Promise.resolve(null),
  ]);
  const hours = steamHours ?? who.hours;
  const shots = mine.filter((s) => s.user_id === id);
  const earned = badges.filter((b) => b.earnedAt !== null).length;
  const ribbon = getRibbon(who.ribbon);
  const isMe = viewer.id === id;
  const joined = new Date(who.created_at.replace(" ", "T") + "Z");
  const bossName = (s: string) => bosses.find((b) => slug(b.name) === s)?.name ?? s;

  const stats: [string, string][] = [
    ["Bosses marked", String(marked.length)],
    ["Badges", `${earned} / ${badges.length}`],
    ["Screenshots", String(shots.length)],
    ["Skill rank", rank ? `#${rank} of ${ranking.length}` : "-"],
  ];

  const facts = (
    [
      ["Favourite biome", who.fav_biome],
      ["Playstyle", who.playstyle],
      ["Hours played", hours === null || hours === undefined ? null : `${hours.toLocaleString("en-GB")}${steamHours !== null ? " (Steam)" : ""}`],
    ] as [string, string | null][]
  ).filter((f): f is [string, string] => !!f[1]);

  return (
    <div className="space-y-14">
      {/* HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
        <div className="w-full max-w-[620px]">
          <RibbonCard
            ribbon={ribbon.id}
            dark={ribbon.dark}
            avatar={<Avatar user={who} size="h-full w-full text-6xl" square />}
          >
            <span className="font-display text-[max(0.45rem,1.5cqw)] tracking-[0.3em] opacity-80">
              Crew member
            </span>
            <h1 className="font-display mt-[0.6cqw] truncate text-[6.1cqw] font-normal leading-none tracking-[0.02em]">
              {who.display_name}
            </h1>
            <div className="mt-[1.2cqw] flex items-center gap-[1.5cqw] text-[max(0.6rem,1.75cqw)]">
              <Badge tone={who.is_admin ? "red" : "grey"}>{who.is_admin ? "Admin" : "Member"}</Badge>
              <span className="truncate opacity-90">{who.role_title}</span>
            </div>
          </RibbonCard>
          <div className="mt-4 sm:hidden">
            <h1 className="font-display break-words text-3xl font-normal leading-tight tracking-[0.03em] text-paper">
              {who.display_name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ash/80">
              <Badge tone={who.is_admin ? "red" : "grey"}>{who.is_admin ? "Admin" : "Member"}</Badge>
              <span>{who.role_title}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard" className="btn-grey btn-sm">
            {isMe ? "Edit on dashboard" : "Back to dashboard"}
          </Link>
        </div>
      </header>

      {/* ABOUT + NUMBERS */}
      <section>
        <p className="panel whitespace-pre-line break-words p-6 text-paper/85">
          {who.note || "Part of the crew."}
        </p>
        <p className="mt-3 text-xs text-ash/50">
          In the crew since {joined.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
        </p>
        {facts.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {facts.map(([label, value]) => (
              <li key={label} className="border border-red/30 bg-black/30 px-4 py-2 text-sm">
                <span className="font-display text-xs tracking-[0.2em] text-red-bright/80">{label}</span>
                <span className="ml-3 text-paper">{value}</span>
              </li>
            ))}
          </ul>
        )}
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {stats.map(([label, value]) => (
            <div key={label} className="panel border-t-2 border-t-paper/30 p-4 sm:p-5">
              <dt className="text-xs uppercase tracking-[0.25em] text-ash/60">{label}</dt>
              <dd className="font-display mt-2 text-3xl text-paper">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {(who.base_image_updated || who.base_name) && (
        <section>
          <SectionTitle hint="Where they live in the world.">Home base</SectionTitle>
          <figure className="panel overflow-hidden">
            {who.base_image_updated ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/base-image/${who.id}?v=${who.base_image_updated}`}
                alt={who.base_name ?? "Their base"}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
            ) : null}
            {who.base_name && (
              <figcaption className="px-5 py-4 font-serif text-2xl italic text-paper">{who.base_name}</figcaption>
            )}
          </figure>
        </section>
      )}

      {/* WHAT THEY ARE UP TO */}
      <section>
        <SectionTitle hint="Raids and builds they said they are coming to.">Coming up</SectionTitle>
        {going.length === 0 ? (
          <p className="panel p-6 text-sm text-ash/60">Nothing planned yet.</p>
        ) : (
          <ul className="panel divide-y divide-white/10">
            {going.map((e) => (
              <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <span className="text-paper">{e.title}</span>
                <span className="text-ash/70">
                  <LocalTime ms={Number(e.starts_at)} />
                  {e.status === "maybe" ? " · maybe" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle hint="Read from their Valheim character by the sync program.">Skills</SectionTitle>
        {shown ? (
          <>
            <LiveRefresh />
            <SkillsPanel
              cards={[
                {
                  id: who.id,
                  name: who.display_name,
                  avatar: <Avatar user={who} size="h-11 w-11 text-lg" />,
                  character: shown.name,
                  characters: count,
                  updated: Number(shown.updated),
                  skills,
                },
              ]}
            />
          </>
        ) : (
          <p className="panel p-6 text-sm text-ash/60">
            {isMe ? "You have" : `${who.display_name} has`} not synced a character yet.
          </p>
        )}
      </section>

      <section>
        <SectionTitle hint="Earned by doing things on the server and the site.">Badges</SectionTitle>
        {earned === 0 ? (
          <p className="panel p-6 text-sm text-ash/60">No badges yet.</p>
        ) : (
          <AchievementsPanel badges={badges} onlyEarned />
        )}
      </section>

      {who.steam_id && (
        <section>
          <SectionTitle hint="The game's own achievements, read from Steam.">Valheim achievements</SectionTitle>
          <Suspense fallback={<div className="h-32 animate-pulse bg-white/5" aria-hidden="true" />}>
            <SteamAchievements steamId={who.steam_id} who={isMe ? "You have" : who.display_name} />
          </Suspense>
        </section>
      )}

      <section>
        <SectionTitle hint="Bosses they marked as defeated.">Boss kills</SectionTitle>
        {marked.length === 0 ? (
          <p className="panel p-6 text-sm text-ash/60">None marked yet.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {marked.map((m) => (
              <li key={m.slug} className="panel p-4">
                <p className="font-display text-lg text-paper">{bossName(m.slug)}</p>
                {m.note && <p className="mt-1 text-sm italic text-ash/70">“{m.note}”</p>}
                {m.at && <p className="mt-1 text-xs text-ash/50">{m.at.slice(0, 10)}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {shots.length > 0 && (
        <section>
          <SectionTitle hint="Pictures they added.">Screenshots</SectionTitle>
          <ScreenshotGallery
            shots={shots.map((s) => ({
              src: `/api/screenshot/${s.id}`,
              thumb: `/api/screenshot/${s.id}?s=t`,
              caption: s.caption,
              by: s.by,
              id: s.id,
              tag: s.tag,
              likes: s.likes,
              canDelete: isMe || !!viewer.is_admin,
            }))}
          />
        </section>
      )}

      <section>
        <SectionTitle hint="What they did lately.">Activity</SectionTitle>
        <ActivityFeed rows={activity.map((a) => ({ ...a, at: Number(a.at) }))} />
      </section>
    </div>
  );
}
