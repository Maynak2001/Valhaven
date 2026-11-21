// Ribbon pictures for the dashboard header (public/ribbons/<id>.webp, made from
// the originals in public/images). `dark` marks light cloth that needs dark text.
export const RIBBONS = [
  { id: "blue", label: "Blue", dark: false },
  { id: "red", label: "Red", dark: false },
  { id: "green", label: "Green", dark: false },
  { id: "purple", label: "Purple", dark: false },
  { id: "orange", label: "Orange", dark: false },
  { id: "black", label: "Black", dark: false },
  { id: "white", label: "White", dark: true },
  { id: "yellow", label: "Yellow", dark: true },
  { id: "redandwhite", label: "Striped", dark: true },
] as const;

export type RibbonId = (typeof RIBBONS)[number]["id"];
export const DEFAULT_RIBBON: RibbonId = "blue";

export function getRibbon(id: string | null | undefined) {
  return RIBBONS.find((r) => r.id === id) ?? RIBBONS[0];
}
