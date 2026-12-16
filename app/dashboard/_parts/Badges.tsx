import { Suspense } from "react";
import AchievementsPanel from "@/components/dashboard/AchievementsPanel";
import SectionTitle from "@/components/dashboard/SectionTitle";
import SteamAchievements from "@/components/dashboard/SteamAchievements";
import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { loadCharacters } from "@/lib/dashboard-data";
import { loadBadges } from "@/lib/player-badges";
import { parseSkills } from "@/lib/skills";
import { steamConfigured } from "@/lib/steam";



export default async function BadgesPart() {
  const user = await requireMember();
  const { myChars, myShown } = await loadCharacters(user);
  const badges = await loadBadges(
    user,
    Object.fromEntries(parseSkills(myShown?.skills ?? null).map((s) => [s.type, s.level])),
    myChars.length > 0,
  );
  return (
    <div className="space-y-14">
      <section>
        <SectionTitle hint="Earned by doing things on the server and the site.">Your badges</SectionTitle>
        <AchievementsPanel badges={badges} />
      </section>

      {steamConfigured() && (
        <section>
          <SectionTitle hint="The game's own achievements, read from Steam.">Valheim achievements</SectionTitle>
          {user.steam_id && (
            <Suspense fallback={<div className="h-32 animate-pulse bg-white/5" aria-hidden="true" />}>
              <SteamAchievements steamId={user.steam_id} who="You have" />
            </Suspense>
          )}
          <p className="mt-4 text-sm text-ash/60">
            {user.steam_id ? "Connected to Steam. " : "Connect your Steam profile to see them here. "}
            <Link href="/dashboard/connection" className="text-paper underline underline-offset-4 hover:text-red-bright">
              Manage on the Connection page
            </Link>
            .
          </p>
        </section>
      )}
    </div>
  );
}
