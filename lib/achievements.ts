import { skillGroup } from "@/lib/skills";

// Badges every member can earn (admin-only actions, like marking bosses, are left out).
// Each one is "a number that has to reach a goal", so locked badges
// can show how far along the player is. Nothing here is stored: the numbers
// come from data the site already has (see Ctx).

export type Ctx = {
  levels: Record<number, number>; // skill id -> level, of the character they show
  screenshots: number;
  rsvpYes: number; // events they said "I'm in" to
  votes: number;
  memberDays: number;
  hasPhoto: boolean;
  synced: boolean;
};

export type Achievement = {
  id: string;
  name: string;
  desc: string;
  icon: string; // a rune
  goal: number;
  value: (c: Ctx) => number;
};

const best = (c: Ctx, only?: (t: number) => boolean) =>
  Math.max(0, ...Object.entries(c.levels).filter(([t]) => !only || only(Number(t))).map(([, l]) => l));

export const ACHIEVEMENTS: Achievement[] = [
  { id: "weapon-master", name: "Weapon Master", icon: "ᛏ", goal: 50, value: (c) => best(c, (t) => skillGroup(t) === "combat"), desc: "Reach level 50 in any combat skill." },
  { id: "master-of-one", name: "Master of One", icon: "ᛗ", goal: 100, value: (c) => best(c), desc: "Reach level 100 in any skill." },
  { id: "all-rounder", name: "Jack of All Trades", icon: "ᛞ", goal: 300, value: (c) => Math.floor(Object.values(c.levels).reduce((n, l) => n + Math.floor(l), 0)), desc: "Reach 300 total skill levels." },
  { id: "lumberjack", name: "Lumberjack", icon: "ᛉ", goal: 40, value: (c) => c.levels[13] ?? 0, desc: "Reach Woodcutting 40." },
  { id: "swift-foot", name: "Swift Foot", icon: "ᚱ", goal: 50, value: (c) => c.levels[102] ?? 0, desc: "Reach Run 50." },
  { id: "angler", name: "Angler", icon: "ᛃ", goal: 20, value: (c) => c.levels[104] ?? 0, desc: "Reach Fishing 20." },
  { id: "photographer", name: "Photographer", icon: "ᚲ", goal: 1, value: (c) => c.screenshots, desc: "Add a screenshot." },
  { id: "cinematographer", name: "Storyteller", icon: "ᛈ", goal: 10, value: (c) => c.screenshots, desc: "Add 10 screenshots." },
  { id: "always-there", name: "Always There", icon: "ᚺ", goal: 3, value: (c) => c.rsvpYes, desc: "Say \"I'm in\" to 3 events." },
  { id: "voice", name: "Voice of the Crew", icon: "ᛁ", goal: 3, value: (c) => c.votes, desc: "Vote in 3 polls." },
  { id: "connected", name: "Connected", icon: "ᛜ", goal: 1, value: (c) => (c.synced ? 1 : 0), desc: "Sync your skills from the game." },
  { id: "face", name: "Face of the Crew", icon: "ᚨ", goal: 1, value: (c) => (c.hasPhoto ? 1 : 0), desc: "Have a profile photo." },
  { id: "old-guard", name: "Old Guard", icon: "ᛊ", goal: 30, value: (c) => c.memberDays, desc: "Be in the crew for 30 days." },
  { id: "elder", name: "Elder of the Hall", icon: "ᚢ", goal: 90, value: (c) => c.memberDays, desc: "Be in the crew for 90 days." },
];

export const byId = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
