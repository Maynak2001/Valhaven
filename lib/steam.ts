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

/**
 * Turns what a player pasted (profile link, custom name or the 17 digit id)
 * into a Steam id, after checking that the profile exists.
 */
export async function resolveSteamProfile(
  input: string,
): Promise<{ id: string; name: string } | { error: string }> {
  if (!steamConfigured()) return { error: "Steam is not set up on this site yet." };
  const text = input.trim().replace(/\/+$/, "");
  let id: string | null = null;
  let vanity: string | null = null;

  const profile = /steamcommunity\.com\/profiles\/(\d{17})/i.exec(text);
  const custom = /steamcommunity\.com\/id\/([A-Za-z0-9_-]{2,64})/i.exec(text);
  if (/^7656119\d{10}$/.test(text)) id = text;
  else if (profile) id = profile[1];
  else if (custom) vanity = custom[1];
  else if (/^[A-Za-z0-9_-]{2,32}$/.test(text)) vanity = text;
  else return { error: "Paste your Steam profile link, like https://steamcommunity.com/id/yourname" };

  if (vanity) {
    const r = await getJson(url("/ISteamUser/ResolveVanityURL/v1/", { vanityurl: vanity }));
    if (!r) return { error: "Could not reach Steam. Try again in a minute." };
    if (r.json?.response?.success !== 1) return { error: "Steam does not know that profile name." };
    id = String(r.json.response.steamid);
  }

  const r = await getJson(url("/ISteamUser/GetPlayerSummaries/v2/", { steamids: id! }));
  if (!r) return { error: "Could not reach Steam. Try again in a minute." };
  const player = r.json?.response?.players?.[0];
  if (!player) return { error: "No Steam profile found for that." };
  return { id: id!, name: String(player.personaname ?? "") };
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
