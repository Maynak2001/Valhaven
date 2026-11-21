// Valheim skill ids (Skills.SkillType) and helpers for the JSON we store.
export const SKILL_NAMES: Record<number, string> = {
  1: "Swords",
  2: "Knives",
  3: "Clubs",
  4: "Polearms",
  5: "Spears",
  6: "Blocking",
  7: "Axes",
  8: "Bows",
  9: "Fire magic",
  10: "Frost magic",
  11: "Unarmed",
  12: "Pickaxes",
  13: "Woodcutting",
  14: "Crossbows",
  15: "Elemental magic",
  16: "Blood magic",
  100: "Jump",
  101: "Sneak",
  102: "Run",
  103: "Swim",
  104: "Fishing",
  105: "Cooking",
  106: "Farming",
  107: "Crafting",
  110: "Ride",
};

export type Skill = { type: number; level: number };

export const skillName = (t: number) => SKILL_NAMES[t] ?? `Skill ${t}`;

/** Parses the JSON column; never throws. */
export function parseSkills(json: string | null): Skill[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json) as Skill[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** Checks what the sync program sent. Returns null when it is not valid. */
export function cleanSkills(input: unknown): Skill[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 40) return null;
  const out: Skill[] = [];
  for (const s of input) {
    const type = Number((s as Skill)?.type);
    const level = Number((s as Skill)?.level);
    if (!Number.isInteger(type) || type < 0 || type > 1000) return null;
    if (!Number.isFinite(level) || level < 0 || level > 100) return null;
    out.push({ type, level: Math.round(level * 10) / 10 });
  }
  return out;
}

export type SkillGroup = "combat" | "gathering" | "movement" | "other";

export const GROUP_INFO: Record<SkillGroup, { label: string; bar: string; text: string }> = {
  combat: { label: "Combat", bar: "bg-red-bright", text: "text-red-bright" },
  gathering: { label: "Gathering & crafting", bar: "bg-emerald-400", text: "text-emerald-300" },
  movement: { label: "Movement", bar: "bg-amber-300", text: "text-amber-200" },
  other: { label: "Other", bar: "bg-ash/60", text: "text-ash" },
};

export function skillGroup(type: number): SkillGroup {
  if ((type >= 1 && type <= 11) || (type >= 14 && type <= 16)) return "combat";
  if (type === 12 || type === 13 || (type >= 104 && type <= 107)) return "gathering";
  if (type === 100 || type === 101 || type === 102 || type === 103 || type === 110) {
    return "movement";
  }
  return "other";
}
