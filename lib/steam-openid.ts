import "server-only";
import crypto from "node:crypto";

// "Sign in through Steam" (OpenID 2.0). Steam tells us which Steam account the
// visitor really controls, so nobody can claim someone else's Steam id.
// Steam never gives us a password or any other detail, only the 17 digit id.
const ENDPOINT = "https://steamcommunity.com/openid/login";
const NS = "http://specs.openid.net/auth/2.0";

const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET is missing or too short (see .env.local).");
  return s;
};
const sign = (uid: number, ts: number) =>
  crypto.createHmac("sha256", secret()).update(`steam.${uid}.${ts}`).digest("base64url");

/** Where Steam sends the visitor back to. It carries a signed note of who started it. */
function returnTo(origin: string, uid: number) {
  const ts = Date.now();
  const u = new URL(`${origin}/api/steam/callback`);
  u.searchParams.set("u", String(uid));
  u.searchParams.set("t", String(ts));
  u.searchParams.set("s", sign(uid, ts));
  return u.toString();
}

export function steamLoginUrl(origin: string, uid: number) {
  const u = new URL(ENDPOINT);
  u.searchParams.set("openid.ns", NS);
  u.searchParams.set("openid.mode", "checkid_setup");
  u.searchParams.set("openid.return_to", returnTo(origin, uid));
  u.searchParams.set("openid.realm", origin);
  u.searchParams.set("openid.identity", `${NS}/identifier_select`);
  u.searchParams.set("openid.claimed_id", `${NS}/identifier_select`);
  return u.toString();
}

/**
 * Checks Steam's answer. Returns the Steam id that logged in, or null when
 * anything is off: wrong person, too old, forged, or Steam says it is not valid.
 */
export async function verifySteamReturn(params: URLSearchParams, uid: number): Promise<string | null> {
  try {
    // 1. the note we put in the return address must be ours, for this user, and fresh
    const rt = params.get("openid.return_to");
    if (!rt) return null;
    const note = new URL(rt).searchParams;
    const ts = Number(note.get("t"));
    const given = Buffer.from(note.get("s") ?? "");
    const want = Buffer.from(sign(uid, ts));
    if (Number(note.get("u")) !== uid || !Number.isFinite(ts)) return null;
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return null;
    if (Date.now() - ts > 10 * 60 * 1000 || ts > Date.now() + 60_000) return null;

    // 2. the shape of the answer
    if (params.get("openid.mode") !== "id_res" || params.get("openid.ns") !== NS) return null;
    if (params.get("openid.op_endpoint") !== ENDPOINT) return null;
    const signed = (params.get("openid.signed") ?? "").split(",");
    for (const f of ["op_endpoint", "claimed_id", "identity", "return_to", "response_nonce", "assoc_handle"]) {
      if (!signed.includes(f)) return null;
    }
    const id = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(params.get("openid.claimed_id") ?? "")?.[1];
    if (!id || params.get("openid.identity") !== params.get("openid.claimed_id")) return null;

    // 3. ask Steam itself whether it really signed this answer
    const body = new URLSearchParams();
    for (const [k, v] of params) if (k.startsWith("openid.")) body.set(k, v);
    body.set("openid.mode", "check_authentication");
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8000),
    });
    const text = await res.text();
    return res.ok && /^is_valid:true$/m.test(text) ? id : null;
  } catch {
    return null;
  }
}
