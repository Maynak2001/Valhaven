"use client";

import { useActionState } from "react";
import { takeDiscordPhoto } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

// Takes the picture from the player's Discord profile. Shown in the photo tab.
export default function DiscordPhotoButton({ available }: { available: boolean }) {
  const [state, action] = useActionState(takeDiscordPhoto, null);
  return (
    <form action={action} className="mt-6 max-w-xl border-t border-white/10 pt-5">
      <p className="text-sm text-ash/70">
        {available
          ? "Or use the picture from your Discord profile."
          : "Your Discord account has no profile picture yet."}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <SubmitButton className="btn-grey btn-sm" pendingText="Getting it...">
          Use my Discord photo
        </SubmitButton>
        {state && (
          <p role="status" className={`text-sm ${state.ok ? "text-emerald-400" : "text-red-bright"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
