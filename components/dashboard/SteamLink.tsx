"use client";

import { useActionState } from "react";
import { linkSteam, unlinkSteam } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

const field =
  "mt-2 w-full border border-paper/20 bg-black/50 px-4 py-3 text-paper outline-none transition placeholder:text-ash/40 focus:border-red-bright";

// Lets a player connect their Steam profile (to show their Valheim achievements),
// or disconnect it again.
export default function SteamLink({ linkedId }: { linkedId: string | null }) {
  const [state, action] = useActionState(linkSteam, null);

  if (linkedId) {
    return (
      <form action={unlinkSteam} className="mt-4 flex flex-wrap items-center gap-4 text-sm text-ash/60">
        <span>Connected to Steam ID {linkedId}.</span>
        <SubmitButton className="btn-ghost btn-sm" pendingText="...">
          Disconnect
        </SubmitButton>
      </form>
    );
  }

  return (
    <form action={action} className="panel p-5 sm:p-6">
      <label className="text-sm text-ash/80">
        Your Steam profile link
        <input
          name="profile"
          required
          maxLength={200}
          placeholder="https://steamcommunity.com/id/yourname"
          className={field}
        />
      </label>
      <p className="mt-2 text-xs leading-relaxed text-ash/50">
        In Steam open your profile and copy the address from the top. Your profile&apos;s <b>Game details</b> must
        be <b>Public</b> (Edit Profile, Privacy Settings), or Steam will not share the achievements.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <SubmitButton pendingText="Checking...">Connect Steam</SubmitButton>
        {state && (
          <p role="status" className={`text-sm ${state.ok ? "text-emerald-400" : "text-red-bright"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
