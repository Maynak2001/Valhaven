import { setMainCharacter } from "@/app/actions";
import Avatar from "@/components/dashboard/Avatar";
import SectionTitle from "@/components/dashboard/SectionTitle";
import SkillsPanel from "@/components/dashboard/SkillsPanel";
import SubmitButton from "@/components/dashboard/SubmitButton";
import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { loadCharacters } from "@/lib/dashboard-data";
import { parseSkills } from "@/lib/skills";



export default async function SkillsPart() {
  const user = await requireMember();
  const { skillCards, myChars, myShown } = await loadCharacters(user);
  return (
    <section>
      <SectionTitle hint="Read from each player's Valheim character by the sync program.">Skills</SectionTitle>
      {myChars.length > 1 && (
        <div className="panel mb-6 p-6">
          <p className="font-display text-lg text-paper">Which character is yours?</p>
          <p className="mt-1 text-sm text-ash/60">Everyone sees only this one in the Skills list below.</p>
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
      <SkillsPanel
        cards={[...skillCards]
          // your own card comes first, then the rest as before
          .sort((x, y) => Number(y.m.id === user.id) - Number(x.m.id === user.id))
          .map(({ m, shown, count }) => ({
          id: m.id,
          name: m.display_name,
          avatar: <Avatar user={m} size="h-11 w-11 text-lg" />,
          character: shown.name,
          characters: count,
          updated: shown.updated,
          skills: parseSkills(shown.skills),
        }))}
      />
      <p className="mt-6 text-sm text-ash/70">
        {myShown
          ? `Showing your character ${myShown.name}. `
          : "Your skills are not here yet. "}
        <Link href="/dashboard/connection" className="text-paper underline underline-offset-4 hover:text-red-bright">
          Set up or check the sync on the Connection page
        </Link>
        .
      </p>
    </section>
  );
}
