// Extra things a player can tell about themselves on their profile.
export const BIOMES = ["Meadows", "Black Forest", "Swamp", "Mountain", "Plains", "Mistlands", "Ashlands", "Deep North", "Ocean"] as const;
export const PLAYSTYLES = ["Builder", "Fighter", "Sailor", "Explorer", "Farmer", "Cook", "Crafter"] as const;

export const pick = <T extends readonly string[]>(list: T, v: string): T[number] | "" =>
  (list as readonly string[]).includes(v) ? v : "";
