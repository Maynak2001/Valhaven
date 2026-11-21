"use client";

import { useActionState } from "react";
import { createEvent } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

const field =
  "mt-2 w-full border border-paper/20 bg-black/50 px-3 py-2.5 text-paper outline-none transition focus:border-red-bright [color-scheme:dark]";

// Admin only. The browser turns the picked date and time (in the admin's own
// time zone) into an exact moment, so everyone else sees it in theirs.
export default function EventForm() {
  const [state, action] = useActionState(createEvent, null);
  return (
    <form
      action={(fd) => {
        fd.set("when", String(new Date(String(fd.get("local"))).getTime()));
        action(fd);
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <label className="text-sm text-ash/80">
        What
        <input name="title" required maxLength={80} placeholder="Fader raid" className={field} />
      </label>
      <label className="text-sm text-ash/80">
        When (your time)
        <input name="local" type="datetime-local" required className={field} />
      </label>
      <label className="text-sm text-ash/80 sm:col-span-2">
        Note (optional)
        <input
          name="note"
          maxLength={200}
          placeholder="Bring fire-resistance mead"
          className={field}
        />
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <SubmitButton>Add event</SubmitButton>
        {state && (
          <p
            role="status"
            className={`text-sm ${state.ok ? "text-emerald-400" : "text-red-bright"}`}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
