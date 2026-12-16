// Everything on the site lives here. Replace the placeholder values.
export const site = {
  name: "Valhaven",
  tagline: "Our private Valheim server.",
  description: "Private Valheim server for a small group of friends.",
  world: "Valhaven", // TODO: world name
  address: "148.113.9.46:28136",
  password: "Ask an admin on Discord",
};

export const navLinks = [
  { label: "About", href: "/#about" },
  { label: "Crew", href: "/#crew" },
  { label: "Bosses", href: "/#bosses" },
  { label: "Gallery", href: "/gallery" },
  { label: "Updates", href: "/updates" },
  { label: "Connect", href: "/#connect" },
  { label: "Rules", href: "/#rules" },
];

// TODO: real names, what each person does, and a line or two about them.
export const crew = [
  {
    name: "Player 1",
    role: "Host",
    note: "Runs the server and leads the boss fights. Replace this with a line about them.",
  },
  {
    name: "Player 2",
    role: "Builder",
    note: "Builds the halls and the bases. Replace this with a line about them.",
  },
  {
    name: "Player 3",
    role: "Explorer",
    note: "First one into every new biome. Replace this with a line about them.",
  },
  {
    name: "Player 4",
    role: "Smith",
    note: "Keeps everyone armed and armoured. Replace this with a line about them.",
  },
  {
    name: "Player 5",
    role: "Hunter",
    note: "Keeps the kitchen stocked. Replace this with a line about them.",
  },
];

// TODO: set defeated to true as you beat each one.
// about / summon / reward / tip fill the pop-up that opens when a boss card is
// clicked. Edit the text freely; leave a field out to hide that part.
export const bosses: {
  name: string;
  biome: string;
  defeated: boolean;
  about: string;
  power?: string;
  summon?: string;
  reward?: string;
  tip?: string;
}[] = [
  {
    name: "Eikthyr",
    biome: "Meadows",
    defeated: false,
    about: "A lightning-wielding stag and the first of the Forsaken. Beating him opens the way to copper and bronze.",
    power: "Uses much less stamina for running, jumping and swimming.",
    summon: "Place 2 Deer Trophies on his altar in the Meadows.",
    reward: "Eikthyr trophy and Hard Antler (for the Antler Pickaxe).",
    tip: "Keep moving. He charges and calls down lightning. A shield and a few healing meads are enough.",
  },
  {
    name: "The Elder",
    biome: "Black Forest",
    defeated: false,
    about: "A giant tree-walker who rules the Black Forest and grows stronger with the roots he throws up.",
    power: "Chopping and mining hit harder, and health comes back faster.",
    summon: "Place 3 Ancient Seeds on his altar.",
    reward: "Elder trophy and the Cryptkey, which opens the Sunken Crypts in the Swamp.",
    tip: "Fire is his weak spot. Stay out of the roots he sends along the ground.",
  },
  {
    name: "Bonemass",
    biome: "Swamp",
    defeated: false,
    about: "A heap of bone and rot that leaves poison wherever it goes.",
    power: "Resist blade, arrow and blunt damage, and blocking costs less stamina.",
    summon: "Place 10 Withered Bones on his altar.",
    reward: "Bonemass trophy and the Wishbone, which helps you find silver.",
    tip: "Bring Poison Resistance mead. Blades and arrows barely scratch him, so use maces and clubs.",
  },
  {
    name: "Moder",
    biome: "Mountain",
    defeated: false,
    about: "A dragon who attacks from the air with frost.",
    power: "A tailwind whenever you sail, more carry weight, faster movement and frost resistance.",
    summon: "Place 3 Dragon Eggs on her altar.",
    reward: "Moder trophy and a Dragon Tear.",
    tip: "Bring Frost Resistance mead and a bow for when she is in the air.",
  },
  {
    name: "Yagluth",
    biome: "Plains",
    defeated: false,
    about: "The Fuling sorcerer-king of the Plains.",
    power: "Resist lightning, hit a bit harder, and farm better.",
    summon: "Place 5 Goblin Totems on his altar.",
    reward: "Yagluth trophy.",
    tip: "He rains meteors and throws elemental attacks. Keep moving and bring resistance meads.",
  },
  {
    name: "The Queen",
    biome: "Mistlands",
    defeated: false,
    about: "The ruler of the Seekers, deep in the Mistlands fog.",
    power: "Eitr comes back much faster, sneaking costs less stamina, and you resist poison.",
    reward: "The Queen's trophy.",
    tip: "Bring plenty of healing and light. Fight with the whole crew.",
  },
  {
    name: "Fader",
    biome: "Ashlands",
    defeated: false,
    about: "The Forsaken of the Ashlands. More details to be added here once we get there.",
    // Check this against the game: sources disagree on Fader.
    power: "Resist fire and get staggered less.",
  },
  // TODO: swap in the real boss name once you know it.
  {
    name: "Deep North",
    biome: "Deep North",
    defeated: false,
    about: "Waiting at the very top of the map. We do not know much yet.",
  },
];

export const steps = [
  "Start Valheim and pick your character.",
  "Start Game, then Join Game, then Join IP.",
  "Enter the address, then the password.",
];

export const rules = [
  "Boss drops and rare finds are shared. Ask before you take.",
  "Fight bosses together. Wait for everyone.",
  "Don't change or break someone else's build without asking.",
  "Only the host restarts or updates the server, after a backup.",
];
