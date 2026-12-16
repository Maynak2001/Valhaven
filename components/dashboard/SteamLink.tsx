import { unlinkSteam } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

const NOTES: Record<string, { ok: boolean; text: string }> = {
  ok: { ok: true, text: "Connected. Steam confirmed it is your account." },
  taken: { ok: false, text: "That Steam account is already connected to another crew member." },
  failed: { ok: false, text: "Steam could not confirm the sign in. Please try again." },
};

// Connects a player's Steam account (to show their Valheim achievements and hours)
// by letting Steam confirm who they are, so nobody can use someone else's account.
export default function SteamLink({ linkedId, result }: { linkedId: string | null; result?: string }) {
  const note = result ? NOTES[result] : undefined;

  return (
    <div>
      {linkedId ? (
        <form action={unlinkSteam} className="mt-4 flex flex-wrap items-center gap-4 text-sm text-ash/60">
          <span>Connected to Steam ID {linkedId} (confirmed by Steam).</span>
          <SubmitButton className="btn-ghost btn-sm" pendingText="...">
            Disconnect
          </SubmitButton>
        </form>
      ) : (
        <div className="panel p-5 sm:p-6">
          {/* a normal link on purpose: it leaves our site for Steam and comes back */}
          <a href="/api/steam/login" className="btn-red">
            Sign in through Steam
          </a>
          <p className="mt-3 max-w-xl text-xs leading-relaxed text-ash/50">
            Steam asks you to sign in and then sends you back here. We only learn your public Steam ID, never your
            password. Your profile&apos;s <b>Game details</b> must be <b>Public</b> (Edit Profile, Privacy Settings), or
            Steam will not share the achievements.
          </p>
        </div>
      )}
      {note && (
        <p role="status" className={`mt-3 text-sm ${note.ok ? "text-emerald-400" : "text-red-bright"}`}>
          {note.text}
        </p>
      )}
    </div>
  );
}
