"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createEvent } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

const NOTE_MAX = 1500;

const field =
  "mt-2 w-full border border-paper/20 bg-black/50 px-4 py-3 text-paper outline-none transition placeholder:text-ash/40 focus:border-red-bright [color-scheme:dark]";

// Admin only. The browser turns the picked date and time (in the admin's own
// time zone) into an exact moment, so everyone else sees it in theirs.
export default function EventForm() {
  const [state, action] = useActionState(createEvent, null);
  const [note, setNote] = useState("");
  const form = useRef<HTMLFormElement>(null);

  // Empty the form once the event is saved.
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form
      ref={form}
      action={(fd) => {
        fd.set("when", String(new Date(String(fd.get("local"))).getTime()));
        action(fd);
      }}
      onReset={() => setNote("")}
      className="grid gap-5 sm:grid-cols-2"
    >
      <label className="text-sm text-ash/80">
        What
        <input
          name="title"
          required
          maxLength={80}
          placeholder="Bonemass boss fight"
          className={field}
        />
      </label>
      <label className="text-sm text-ash/80">
        When (your time)
        <input name="local" type="datetime-local" required className={field} />
      </label>

      <div className="sm:col-span-2">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="event-note" className="text-sm text-ash/80">
            Details (optional)
          </label>
          <span
            className={`text-xs tabular-nums ${note.length > NOTE_MAX - 100 ? "text-red-bright" : "text-ash/50"}`}
          >
            {note.length} / {NOTE_MAX}
          </span>
        </div>
        <textarea
          id="event-note"
          name="note"
          rows={6}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={
            "Meet at the base at 10:30.\nBring fire resistance mead and a good bow.\nWe go through the portal together, nobody runs ahead."
          }
          className={`${field} resize-y leading-relaxed`}
        />
        <p className="mt-2 text-xs text-ash/50">
          Write as much as you need. Line breaks are kept, and the crew sees it just as you type it.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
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
