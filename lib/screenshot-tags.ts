// The albums a screenshot can be put in. The key is what is stored, the
// label is what people see. An empty key means "no album".
export const SHOT_TAGS = [
  { key: "boss", label: "Bosses" },
  { key: "base", label: "Base" },
  { key: "sailing", label: "Sailing" },
  { key: "scenery", label: "Scenery" },
  { key: "funny", label: "Funny" },
] as const;

export type ShotTag = (typeof SHOT_TAGS)[number]["key"];

export const tagLabel = (key: string | null | undefined) =>
  SHOT_TAGS.find((t) => t.key === key)?.label ?? null;

export const isShotTag = (key: string): key is ShotTag => SHOT_TAGS.some((t) => t.key === key);
