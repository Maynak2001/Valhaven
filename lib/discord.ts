import "server-only";

// Posts a message to a Discord channel through a webhook.
// Set DISCORD_WEBHOOK_URL (Channel settings > Integrations > Webhooks).
// Without it this does nothing. Never throws: a Discord problem must not
// break the action the member just did.
export async function notifyDiscord(text: string) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url || !url.startsWith("https://discord.com/api/webhooks/")) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "Valhaven",
        content: text.slice(0, 1800),
        allowed_mentions: { parse: [] }, // names can never ping @everyone
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {}
}

/** Keeps a member's name from breaking the Markdown of a message. */
export const safe = (s: string) => s.replace(/[*_`~|>\\]/g, "");
