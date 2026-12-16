// What is new on the site, by version. On every commit that changes how the
// site looks or works:
//   1. add a new release at the TOP of RELEASES (bump the version:
//      patch 1.3.1 = fixes, minor 1.4.0 = new things, major 2.0.0 = big changes),
//   2. list what is new in plain words,
//   3. set "version" in package.json to the same number.
// The Updates page and the version shown in the dashboard come from here.

export type Change = { tag: "New" | "Better" | "Fix"; text: string };
export type Release = { version: string; date: string; title: string; changes: Change[] };

export const RELEASES: Release[] = [
  {
    version: "1.3.0",
    date: "2026-12-16",
    title: "Server page, updates and Steam",
    changes: [
      { tag: "Better", text: "Server page redesigned: live status card with the players who are on right now." },
      { tag: "Better", text: "The server history graph updates by itself every 15 seconds." },
      { tag: "New", text: "Uptime ring, busiest hours and an outage list on the server page." },
      { tag: "New", text: "Updates page that shows what is new in every version." },
      { tag: "New", text: "Steam sign-in through Steam itself, so nobody can use somebody else's Steam ID. Old typed-in IDs need to be connected again once." },
      { tag: "Fix", text: "Dashboard pages show a loading placeholder instead of an error while they load." },
    ],
  },
  {
    version: "1.2.0",
    date: "2026-12-15",
    title: "World map",
    changes: [
      { tag: "New", text: "The real game map, with the places the crew has explored." },
      { tag: "New", text: "Crew colours show who explored what. Pins for bosses, bases and beds." },
      { tag: "New", text: "Fullscreen map. Zoom no longer scrolls the page." },
    ],
  },
  {
    version: "1.1.0",
    date: "2026-12-10",
    title: "Gallery and profiles",
    changes: [
      { tag: "New", text: "Likes, albums and tags in the gallery, and uploading many screenshots at once." },
      { tag: "Better", text: "Zoom in the viewer, sort and filter, and thumbnails for faster loading." },
      { tag: "New", text: "Add your biome, play style, hours and base (name and photo) to your profile." },
      { tag: "New", text: "The top bar shows whether the server is online." },
    ],
  },
];

export const SITE_VERSION = RELEASES[0].version;
