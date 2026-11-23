import "server-only";

/**
 * The user's Discord profile picture as JPEG bytes, or null (no custom
 * avatar, Discord is slow, or the file is not a normal JPEG).
 */
export async function fetchDiscordPhoto(
  discordId: string,
  hash: string | null | undefined,
): Promise<Uint8Array | null> {
  if (!hash || !/^[A-Za-z0-9_]+$/.test(hash) || !/^\d+$/.test(discordId)) return null;
  try {
    const res = await fetch(
      `https://cdn.discordapp.com/avatars/${discordId}/${hash}.jpg?size=1024`,
      { signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    return jpeg && bytes.length <= 900_000 ? bytes : null;
  } catch {
    return null;
  }
}
