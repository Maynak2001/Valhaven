import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { logout, manageMember, setMainCharacter, toggleBoss } from "@/app/actions";
import Avatar from "@/components/dashboard/Avatar";
import Badge from "@/components/dashboard/Badge";
import SectionTitle from "@/components/dashboard/SectionTitle";
import ProfileEditor from "@/components/dashboard/ProfileEditor";
import ProfileHeader from "@/components/dashboard/ProfileHeader";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import AchievementsPanel from "@/components/dashboard/AchievementsPanel";
import AnnouncementBanner from "@/components/dashboard/AnnouncementBanner";
import SteamAchievements from "@/components/dashboard/SteamAchievements";
import SteamLink from "@/components/dashboard/SteamLink";
import PollsPanel, { type PollData } from "@/components/dashboard/PollsPanel";
import UptimeChart from "@/components/dashboard/UptimeChart";
import Leaderboard from "@/components/dashboard/Leaderboard";
import ScreenshotGallery from "@/components/ScreenshotGallery";
import ScreenshotUploader from "@/components/dashboard/ScreenshotUploader";
import EventsPanel, { type EventData } from "@/components/dashboard/EventsPanel";
import ServerStatus from "@/components/dashboard/ServerStatus";
import SkillsPanel from "@/components/dashboard/SkillsPanel";
import SyncCard from "@/components/dashboard/SyncCard";
import SubmitButton from "@/components/dashboard/SubmitButton";
import { firstImage, slug } from "@/lib/assets";
import { getAnnouncement } from "@/lib/announcement";
import { getCurrentUser } from "@/lib/auth";
import { getScreenshots } from "@/lib/data";
import { loadBadges } from "@/lib/player-badges";
import { steamConfigured } from "@/lib/steam";
import { query, USER_COLS, type UserRow } from "@/lib/db";
import { getRibbon } from "@/lib/ribbons";
import { parseSkills } from "@/lib/skills";
import { bosses } from "@/lib/site";

export const metadata = { title: "Crew dashboard" };

export default function DashboardPage() {
  return (
    <main className="min-h-screen flex-1 bg-[radial-gradient(ellipse_at_50%_0%,#1b2326,#000_70%)] px-6 pb-24 pt-32">
      <div className="mx-auto max-w-5xl">
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard />
        </Suspense>
      </div>
    </main>
  );
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-8" aria-hidden="true">
      <div className="h-24 bg-white/5" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 bg-white/5" />
        ))}
      </div>
      <div className="h-80 bg-white/5" />
    </div>
  );
}

// Events that have not started yet, or started within the last few hours.
// (Kept outside the component because it reads the clock.)
function upcomingEvents() {
  return query<{ id: number; title: string; note: string; starts_at: number }>(
    "SELECT id, title, note, starts_at FROM events WHERE starts_at > ? ORDER BY starts_at",
    [Date.now() - 3 * 3600_000],
  );
}

async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/discord");

  if (!user.approved) {
    return (
      <div className="panel mx-auto max-w-xl p-10 text-center">
        <p className="label justify-center after:hidden">Almost there</p>
        <h1 className="h-rune mt-5 text-4xl">Waiting for approval</h1>
        <p className="mt-6 text-paper/80">
          You are logged in as{" "}
          <strong className="text-paper">{user.username}</strong>. An admin has
          to approve you before you can use the crew dashboard. Ask them in
          Discord, then refresh this page.
        </p>
        <form action={logout} className="mt-8">
          <button className="btn-ghost">Log out</button>
        </form>
      </div>
    );
  }

  const [bossRows, members] = await Promise.all([
    query<{
      slug: string;
      defeated: number;
      by: string | null;
      at: string | null;
      note: string | null;
    }>(
      `SELECT b.slug, b.defeated, u.display_name AS by, b.defeated_at AS at, b.note
       FROM bosses b LEFT JOIN users u ON u.id = b.defeated_by`,
    ),
    user.is_admin
      ? query<UserRow>(`SELECT ${USER_COLS} FROM users ORDER BY approved, id`)
      : Promise.resolve([] as UserRow[]),
  ]);
  const charRows = await query<{
    user_id: number;
    name: string;
    skills: string;
    updated: number;
  }>("SELECT user_id, name, skills, updated FROM characters ORDER BY updated DESC");
  const people = await query<UserRow>(
    `SELECT ${USER_COLS} FROM users WHERE approved = 1 AND id IN (SELECT user_id FROM characters)`,
  );
  // One card per player: the character they chose, else the one saved last.
  const skillCards = people
    .map((m) => {
      const mine = charRows.filter((c) => c.user_id === m.id);
      const shown = mine.find((c) => c.name === m.main_character) ?? mine[0];
      return { m, shown, count: mine.length };
    })
    .sort((a, b) => b.shown.updated - a.shown.updated);
  const myChars = charRows.filter((c) => c.user_id === user.id);
  const myShown = myChars.find((c) => c.name === user.main_character) ?? myChars[0];
  const eventRows = await upcomingEvents();
  const rsvpRows = await query<{
    event_id: number;
    user_id: number;
    status: string;
    name: string;
  }>(
    `SELECT r.event_id, r.user_id, r.status, u.display_name AS name
     FROM event_rsvp r JOIN users u ON u.id = r.user_id ORDER BY u.display_name`,
  );
  const events: EventData[] = eventRows.map((e) => ({
    ...e,
    rsvps: rsvpRows.filter((r) => r.event_id === e.id),
  }));
  const activityRows = await query<{ id: number; at: number; text: string }>(
    "SELECT id, at, text FROM activity ORDER BY id DESC LIMIT 15",
  );
  const [announcement, shots] = await Promise.all([getAnnouncement(), getScreenshots()]);
  const crewList = await query<UserRow>(
    `SELECT ${USER_COLS} FROM users WHERE approved = 1 ORDER BY is_admin DESC, id`,
  );
  const pollRows = await query<{ id: number; question: string; closed: number; by: string | null }>(
    `SELECT p.id, p.question, p.closed, u.display_name AS by
     FROM polls p LEFT JOIN users u ON u.id = p.created_by
     ORDER BY p.closed, p.id DESC LIMIT 8`,
  );
  const optionRows = await query<{ id: number; poll_id: number; text: string }>(
    "SELECT id, poll_id, text FROM poll_options ORDER BY poll_id, pos",
  );
  const voteRows = await query<{ poll_id: number; option_id: number; user_id: number; name: string }>(
    "SELECT v.poll_id, v.option_id, v.user_id, u.display_name AS name FROM poll_votes v JOIN users u ON u.id = v.user_id",
  );
  const polls: PollData[] = pollRows.map((p) => ({
    id: p.id,
    question: p.question,
    closed: !!p.closed,
    by: p.by,
    options: optionRows
      .filter((o) => o.poll_id === p.id)
      .map((o) => ({
        id: o.id,
        text: o.text,
        voters: voteRows
          .filter((v) => v.option_id === o.id)
          .map((v) => ({ id: v.user_id, name: v.name })),
      })),
  }));
  const badges = await loadBadges(
    user,
    Object.fromEntries(parseSkills(myShown?.skills ?? null).map((s) => [s.type, s.level])),
    myChars.length > 0,
  );
  const state = new Map(bossRows.map((r) => [r.slug, r]));
  const isDone = (name: string, fallback: boolean) =>
    state.has(slug(name)) ? !!state.get(slug(name))!.defeated : fallback;

  const defeatedCount = bosses.filter((b) => isDone(b.name, b.defeated)).length;
  const pending = members.filter((m) => !m.approved);
  const memberCount = user.is_admin
    ? members.filter((m) => m.approved).length
    : null;
  const photoUrl = user.image_updated
    ? `/api/crew-image/${user.id}?v=${user.image_updated}`
    : null;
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
              <Badge tone={user.is_admin ? "red" : "grey"}>
                {user.is_admin ? "Admin" : "Member"}
              </Badge>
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
              <Badge tone={user.is_admin ? "red" : "grey"}>
                {user.is_admin ? "Admin" : "Member"}
              </Badge>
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
          isAdmin={!!user.is_admin}
          ribbon={ribbon.id}
          photoUrl={photoUrl}
          discordPhoto={!!user.discord_avatar}
        />
      </ProfileHeader>

      <div className="space-y-4">
        <Suspense fallback={null}>
          <ServerStatus />
        </Suspense>
        <Suspense fallback={null}>
          <UptimeChart />
        </Suspense>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="panel col-span-2 border-t-2 border-t-red-bright p-5 sm:col-span-1 sm:p-6">
          <p className="text-xs uppercase tracking-[0.25em] text-ash/60">
            Bosses defeated
          </p>
          <p className="font-display mt-2 text-4xl text-paper">
            {defeatedCount}
            <span className="text-2xl text-ash/50"> / {bosses.length}</span>
          </p>
          <div className="mt-4 h-1.5 bg-white/10">
            <div
              className="h-full bg-red-bright"
              style={{ width: `${(defeatedCount / bosses.length) * 100}%` }}
            />
          </div>
        </div>
        <div className="panel border-t-2 border-t-paper/30 p-5 sm:p-6">
          <p className="text-xs uppercase tracking-[0.25em] text-ash/60">
            {user.is_admin ? "Crew members" : "Your role"}
          </p>
          <p className="font-display mt-2 text-4xl text-paper">
            {memberCount ?? user.role_title}
          </p>
        </div>
        <div
          className={`panel border-t-2 p-5 sm:p-6 ${user.is_admin && pending.length > 0 ? "border-t-amber-400" : "border-t-paper/30"}`}
        >
          <p className="text-xs uppercase tracking-[0.25em] text-ash/60">
            {user.is_admin ? "Waiting for approval" : "Your photo"}
          </p>
          <p className="font-display mt-2 text-4xl text-paper">
            {user.is_admin ? pending.length : photoUrl ? "Added" : "Missing"}
          </p>
        </div>
      </div>

      {/* THE CREW */}
      <section>
        <SectionTitle hint="Tap someone to see what they are up to.">The crew</SectionTitle>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {crewList.map((c) => (
            <li key={c.id}>
              <Link
                href={`/crew/${c.id}`}
                className="panel flex items-center gap-4 p-4 transition hover:border-paper/40"
              >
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

      {/* EVENTS */}
      <section>
        <SectionTitle hint="Raids and builds the crew has planned. Say if you are coming.">
          Coming up
        </SectionTitle>
        <EventsPanel events={events} userId={user.id} isAdmin={!!user.is_admin} />
      </section>

      {/* POLLS */}
      <section>
        <SectionTitle hint="Quick votes. Tap an answer, tap another to change it.">
          Polls
        </SectionTitle>
        <PollsPanel polls={polls} userId={user.id} isAdmin={!!user.is_admin} />
      </section>

      {/* BOSSES */}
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
                <div className="relative h-24 bg-gradient-to-br sm:h-36 from-[#16303a] via-[#0b1518] to-black">
                  {img && (
                    <Image
                      src={img}
                      alt=""
                      fill
                      sizes="260px"
                      className={`object-cover ${done ? "" : "grayscale"}`}
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#07090a] to-transparent" />
                  <span className="absolute right-2 top-2">
                    <Badge tone={done ? "green" : "red"}>
                      {done ? "Defeated" : "Alive"}
                    </Badge>
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <p className="font-display text-lg text-paper">{b.name}</p>
                  <p className="text-xs uppercase tracking-[0.2em] text-ash/50">
                    {b.biome}
                  </p>
                  <p className="mt-2 min-h-5 flex-1 text-xs text-ash/60">
                    {done && row?.by
                      ? `Marked by ${row.by}${row.at ? ` on ${row.at.slice(0, 10)}` : ""}`
                      : ""}
                    {done && row?.note && (
                      <span className="mt-1 block break-words italic text-ash/80">
                        &ldquo;{row.note}&rdquo;
                      </span>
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

      {/* SKILLS */}
      <section>
        <SectionTitle hint="Read from each player's Valheim character by the sync program.">
          Skills
        </SectionTitle>
        <SkillsPanel
          cards={skillCards.map(({ m, shown, count }) => ({
            id: m.id,
            name: m.display_name,
            avatar: <Avatar user={m} size="h-11 w-11 text-lg" />,
            character: shown.name,
            characters: count,
            updated: shown.updated,
            skills: parseSkills(shown.skills),
          }))}
        />
        {myChars.length > 1 && (
          <div className="panel mt-6 p-6">
            <p className="font-display text-lg text-paper">Which character is yours?</p>
            <p className="mt-1 text-sm text-ash/60">
              Everyone sees only this one in the Skills list above.
            </p>
            <ul className="mt-4 flex flex-wrap gap-3">
              {myChars.map((c) => {
                const active = c.name === myShown?.name;
                return (
                  <li key={c.name}>
                    <form action={setMainCharacter}>
                      <input type="hidden" name="name" value={c.name} />
                      <SubmitButton
                        className={`${active ? "btn-red" : "btn-grey"} btn-sm`}
                        pendingText="..."
                      >
                        {c.name}
                        {active ? " (shown)" : ""}
                      </SubmitButton>
                    </form>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <div className="mt-6">
          <SyncCard
            character={myShown?.name ?? null}
            lastSynced={myShown?.updated ?? null}
            downloadUrl={process.env.SYNC_DOWNLOAD_URL || "/downloads/valhaven-sync.exe"}
          />
        </div>
      </section>

      {/* LEADERBOARD */}
      {skillCards.length > 0 && (
        <section>
          <SectionTitle hint="Who is the best at what, from the synced characters.">
            Leaderboard
          </SectionTitle>
          <Leaderboard
            meId={user.id}
            players={skillCards.map(({ m, shown }) => ({
              id: m.id,
              name: m.display_name,
              image: m.image_updated ? `/api/crew-image/${m.id}?v=${m.image_updated}` : null,
              levels: Object.fromEntries(parseSkills(shown.skills).map((s) => [s.type, s.level])),
            }))}
          />
        </section>
      )}

      {/* BADGES */}
      <section>
        <SectionTitle hint="Earned by doing things on the server and the site.">
          Your badges
        </SectionTitle>
        <AchievementsPanel badges={badges} />
      </section>

      {/* VALHEIM ACHIEVEMENTS (from Steam) */}
      {steamConfigured() && (
        <section>
          <SectionTitle hint="The game's own achievements, read from Steam.">
            Valheim achievements
          </SectionTitle>
          {user.steam_id && (
            <Suspense fallback={<div className="h-32 animate-pulse bg-white/5" aria-hidden="true" />}>
              <SteamAchievements steamId={user.steam_id} who="You have" />
            </Suspense>
          )}
          <SteamLink linkedId={user.steam_id} />
        </section>
      )}

      {/* SCREENSHOTS */}
      <section>
        <SectionTitle hint="Pictures from the game. They also show on the home page.">
          Screenshots
        </SectionTitle>
        <ScreenshotUploader />
        {shots.length > 0 && (
          <div className="mt-6">
            <ScreenshotGallery
              shots={shots.map((s) => ({
                src: `/api/screenshot/${s.id}`,
                caption: s.caption,
                by: s.by,
                id: s.id,
                canDelete: s.user_id === user.id || !!user.is_admin,
              }))}
            />
          </div>
        )}
      </section>

      {/* ACTIVITY */}
      <section>
        <SectionTitle hint="What the crew did lately.">Activity</SectionTitle>
        <ActivityFeed rows={activityRows} />
      </section>

      {/* ADMIN */}
      {user.is_admin ? (
        <section>
          <SectionTitle hint="Approve new people, or remove someone who should not be here.">
            Members
          </SectionTitle>
          {pending.length > 0 && (
            <p className="mb-4 border border-red/40 bg-red/10 px-4 py-3 text-sm text-paper">
              {pending.length}{" "}
              {pending.length === 1 ? "person is" : "people are"} waiting for
              approval.
            </p>
          )}
          <ul className="space-y-3">
            {members.map((m) => (
              <li
                key={m.id}
                className={`panel flex flex-wrap items-center justify-between gap-4 border-l-2 p-4 ${m.approved ? "border-l-transparent" : "border-l-amber-400"}`}
              >
                <div className="flex items-center gap-4">
                  <Avatar user={m} />
                  <div>
                    <p className="font-display text-lg text-paper">
                      {m.approved ? (
                        <Link href={`/crew/${m.id}`} className="hover:text-red-bright">
                          {m.display_name}
                        </Link>
                      ) : (
                        m.display_name
                      )}{" "}
                      <span className="text-sm normal-case tracking-normal text-ash/50">
                        @{m.username}
                      </span>
                    </p>
                    <div className="mt-1">
                      {m.is_admin ? (
                        <Badge tone="red">Admin</Badge>
                      ) : m.approved ? (
                        <Badge tone="green">Member</Badge>
                      ) : (
                        <Badge tone="grey">Pending</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!m.approved && (
                    <MemberButton
                      id={m.id}
                      action="approve"
                      label="Approve"
                      primary
                    />
                  )}
                  {m.approved && !m.is_admin && (
                    <MemberButton
                      id={m.id}
                      action="make_admin"
                      label="Make admin"
                    />
                  )}
                  {m.is_admin && m.id !== user.id && (
                    <MemberButton
                      id={m.id}
                      action="remove_admin"
                      label="Remove admin"
                    />
                  )}
                  {m.approved && m.id !== user.id && (
                    <MemberButton id={m.id} action="remove" label="Remove" />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function MemberButton({
  id,
  action,
  label,
  primary,
}: {
  id: number;
  action: string;
  label: string;
  primary?: boolean;
}) {
  return (
    <form action={manageMember}>
      <input type="hidden" name="user_id" value={id} />
      <input type="hidden" name="action" value={action} />
      <SubmitButton
        className={`${primary ? "btn-red" : "btn-grey"} btn-sm`}
        pendingText="..."
      >
        {label}
      </SubmitButton>
    </form>
  );
}
