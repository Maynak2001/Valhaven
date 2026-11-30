import { setMainCharacter } from "@/app/actions";
import Avatar from "@/components/dashboard/Avatar";
import SectionTitle from "@/components/dashboard/SectionTitle";
import SkillsPanel from "@/components/dashboard/SkillsPanel";
import SubmitButton from "@/components/dashboard/SubmitButton";
import SyncCard from "@/components/dashboard/SyncCard";
import { requireMember } from "@/lib/auth";
import { loadCharacters } from "@/lib/dashboard-data";
import { parseSkills } from "@/lib/skills";



export default async function SkillsPart() {
  const user = await requireMember();
  const { skillCards, myChars, myShown } = await loadCharacters(user);
  return (
    <section>
      <SectionTitle hint="Read from each player's Valheim character by the sync program.">Skills</SectionTitle>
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
          <p className="mt-1 text-sm text-ash/60">Everyone sees only this one in the Skills list above.</p>
          <ul className="mt-4 flex flex-wrap gap-3">
            {myChars.map((c) => {
              const active = c.name === myShown?.name;
              return (
                <li key={c.name}>
                  <form action={setMainCharacter}>
                    <input type="hidden" name="name" value={c.name} />
                    <SubmitButton className={`${active ? "btn-red" : "btn-grey"} btn-sm`} pendingText="...">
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
  );
}
