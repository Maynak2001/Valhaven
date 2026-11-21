import {
  GROUP_INFO,
  SKILL_NAMES,
  skillGroup,
  skillName,
  type Skill,
  type SkillGroup,
} from "@/lib/skills";

export type SkillCardData = {
  id: number;
  name: string;
  avatar: React.ReactNode;
  character: string;
  characters: number;
  updated: number;
  skills: Skill[];
};

const ORDER: SkillGroup[] = ["combat", "gathering", "movement", "other"];

// "Crew records": for every skill, who has the highest level. Only skills
// that somebody has actually trained (level 1 or more).
function Records({ cards }: { cards: SkillCardData[] }) {
  const best = new Map<number, { level: number; who: string }>();
  for (const c of cards) {
    for (const s of c.skills) {
      const cur = best.get(s.type);
      if (s.level >= 1 && (!cur || s.level > cur.level)) {
        best.set(s.type, { level: s.level, who: c.name });
      }
    }
  }
  const list = [...best.entries()].sort((a, b) => b[1].level - a[1].level).slice(0, 8);
  if (list.length === 0) return null;
  return (
    <div className="mb-6">
      <p className="mb-3 text-xs uppercase tracking-[0.25em] text-ash/60">Crew records</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {list.map(([type, r]) => (
          <li key={type} className="panel border-t-2 border-t-paper/30 p-3">
            <p className="text-xs uppercase tracking-[0.15em] text-ash/60">{skillName(type)}</p>
            <p className="font-display mt-1 text-3xl leading-none text-paper">
              {Math.floor(r.level)}
            </p>
            <p className="mt-1 truncate text-xs text-ash/70">{r.who}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Card({ c: raw }: { c: SkillCardData }) {
  // Skills we do not know the name of are hidden until they have a level.
  const c = { ...raw, skills: raw.skills.filter((s) => SKILL_NAMES[s.type] || s.level >= 1) };
  const total = c.skills.reduce((n, s) => n + Math.floor(s.level), 0);
  const top = [...c.skills].sort((a, b) => b.level - a.level)[0];
  return (
    <li className="panel p-5">
      <div className="flex items-center gap-3">
        {c.avatar}
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-xl text-paper">{c.name}</p>
          <p className="truncate text-xs text-ash/50">
            {c.character}
            {c.characters > 1 ? ` · ${c.characters} characters` : ""} · synced{" "}
            {new Date(c.updated).toLocaleDateString()}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl leading-none text-paper">{total}</p>
          <p className="mt-1 text-[0.65rem] uppercase tracking-[0.2em] text-ash/50">total</p>
        </div>
      </div>
      {top && top.level >= 1 && (
        <p className="mt-3 text-xs text-ash/60">
          Best skill:{" "}
          <span className="text-paper">
            {skillName(top.type)} {Math.floor(top.level)}
          </span>
        </p>
      )}

      {ORDER.map((g) => {
        const list = c.skills.filter((s) => skillGroup(s.type) === g).sort((a, b) => b.level - a.level);
        if (list.length === 0) return null;
        const info = GROUP_INFO[g];
        return (
          <div key={g} className="mt-5">
            <p className={`mb-2 text-[0.65rem] uppercase tracking-[0.25em] ${info.text}`}>
              {info.label}
            </p>
            <ul className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
              {list.map((s) => (
                <li key={s.type} className={s.level < 1 ? "opacity-40" : ""}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-ash/85">{skillName(s.type)}</span>
                    <span className="font-display text-paper">{Math.floor(s.level)}</span>
                  </div>
                  <div className="mt-1 h-1.5 bg-white/10">
                    <div className={`h-full ${info.bar}`} style={{ width: `${s.level}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </li>
  );
}

export default function SkillsPanel({ cards }: { cards: SkillCardData[] }) {
  if (cards.length === 0) {
    return (
      <p className="panel p-6 text-sm text-ash/60">
        Nobody has synced yet. Set it up below and your skills will show here.
      </p>
    );
  }
  return (
    <>
      <Records cards={cards} />
      <ul className="grid gap-5 lg:grid-cols-2">
        {cards.map((c) => (
          <Card key={c.id} c={c} />
        ))}
      </ul>
    </>
  );
}
