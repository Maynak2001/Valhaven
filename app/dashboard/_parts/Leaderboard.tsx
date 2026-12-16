import Link from "next/link";
import Leaderboard from "@/components/dashboard/Leaderboard";
import SectionTitle from "@/components/dashboard/SectionTitle";
import { requireMember } from "@/lib/auth";
import { loadCharacters } from "@/lib/dashboard-data";
import { parseSkills } from "@/lib/skills";



export default async function LeaderboardPart() {
  const user = await requireMember();
  const { skillCards } = await loadCharacters(user);
  return (
    <section>
      <SectionTitle hint="Who is the best at what, from the synced characters.">Leaderboard</SectionTitle>
      {skillCards.length === 0 ? (
        <p className="panel p-6 text-sm text-ash/60">
          Nobody has synced yet. Set it up on the{" "}
          <Link href="/dashboard/connection" className="text-paper underline underline-offset-4">
            Connection page
          </Link>{" "}
          and the ranking appears here.
        </p>
      ) : (
        <Leaderboard
          meId={user.id}
          players={skillCards.map(({ m, shown }) => ({
            id: m.id,
            name: m.display_name,
            image: m.image_updated ? `/api/crew-image/${m.id}?v=${m.image_updated}` : null,
            levels: Object.fromEntries(parseSkills(shown.skills).map((s) => [s.type, s.level])),
          }))}
        />
      )}
    </section>
  );
}
