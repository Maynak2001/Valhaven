import "server-only";
import { cacheLife } from "next/cache";

// Valheim's Steam achievements, through Steam's Web API (needs STEAM_API_KEY).
// A player's Steam profile must have "Game details" set to Public.
const BASE = "https://api.steampowered.com";
const APP_ID = 892970; // Valheim

export const steamConfigured = () => !!process.env.STEAM_API_KEY;

const url = (path: string, params: Record<string, string>) =>
  `${BASE}${path}?${new URLSearchParams({ key: process.env.STEAM_API_KEY ?? "", ...params })}`;

// Steam answers with loose JSON; the callers check the parts they use.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getJson(u: string): Promise<{ status: number; json: any } | null> {
  try {
    const res = await fetch(u, { signal: AbortSignal.timeout(8000) });
    return { status: res.status, json: await res.json().catch(() => null) };
  } catch {
    return null;
  }
}

export type SteamAchievement = {
  id: string;
  name: string;
  description: string;
  achieved: boolean;
  at: number; // unlock time in ms, 0 when locked
  icon: string | null;
};
export type SteamResult =
  | { state: "ok"; list: SteamAchievement[] }
  | { state: "private" }
  | { state: "error" };

// Icons for each achievement (the player call has none). Rarely changes.
async function icons(): Promise<Map<string, { icon: string; gray: string }>> {
  "use cache";
  cacheLife("days");
  const r = await getJson(url("/ISteamUserStats/GetSchemaForGame/v2/", { appid: String(APP_ID), l: "english" }));
  const list = (r?.json?.game?.availableGameStats?.achievements ?? []) as {
    name: string;
    icon: string;
    icongray: string;
  }[];
  // Steam's old picture addresses no longer work; the same files live here now.
  const pic = (u: string) => {
    const hash = /([0-9a-f]{40})\.jpg/i.exec(u)?.[1];
    return hash ? `https://shared.cloudflare.steamstatic.com/community_assets/images/apps/${APP_ID}/${hash}.jpg` : "";
  };
  return new Map(list.map((a) => [a.name, { icon: pic(a.icon), gray: pic(a.icongray) }]));
}

/** The 53 achievements with the player's progress. Cached for a few minutes. */
export async function getSteamAchievements(steamId: string): Promise<SteamResult> {
  "use cache";
  cacheLife("minutes");
  if (!steamConfigured() || !/^\d{17}$/.test(steamId)) return { state: "error" };
  const r = await getJson(
    url("/ISteamUserStats/GetPlayerAchievements/v1/", { steamid: steamId, appid: String(APP_ID), l: "english" }),
  );
  if (!r) return { state: "error" };
  const stats = r.json?.playerstats;
  if (r.status === 403 || /not public/i.test(String(stats?.error ?? ""))) return { state: "private" };
  if (!stats?.success || !Array.isArray(stats.achievements)) return { state: "error" };

  const art = await icons();
  const list: SteamAchievement[] = stats.achievements.map(
    (a: { apiname: string; achieved: number; unlocktime: number; name?: string; description?: string }) => {
      const pic = art.get(a.apiname);
      const achieved = a.achieved === 1;
      return {
        id: a.apiname,
        name: a.name || a.apiname,
        description: a.description ?? "",
        achieved,
        at: achieved ? a.unlocktime * 1000 : 0,
        icon: pic ? (achieved ? pic.icon : pic.gray) || null : null,
      };
    },
  );
  return { state: "ok", list };
}

/** Hours the player has in Valheim, or null (no key, private "Game details", or no answer). */
export async function getSteamHours(steamId: string): Promise<number | null> {
  "use cache";
  cacheLife("hours");
  if (!steamConfigured() || !/^\d{17}$/.test(steamId)) return null;
  const r = await getJson(
    url("/IPlayerService/GetOwnedGames/v1/", {
      steamid: steamId,
      include_played_free_games: "1",
      "appids_filter[0]": String(APP_ID),
    }),
  );
  const game = r?.json?.response?.games?.[0];
  if (!game || typeof game.playtime_forever !== "number") return null;
  return Math.round(game.playtime_forever / 60);
}
