"use client";

import { useActionState, useEffect, useRef } from "react";
import { createPoll } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

const field =
  "mt-2 w-full border border-paper/20 bg-black/50 px-4 py-3 text-paper outline-none transition placeholder:text-ash/40 focus:border-red-bright";

// Admin only: a question and 2 to 6 answers, one per line.
export default function PollForm() {
  const [state, action] = useActionState(createPoll, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="grid gap-5">
      <label className="text-sm text-ash/80">
        Question
        <input
          name="question"
          required
          maxLength={120}
          placeholder="Which boss do we fight next?"
          className={field}
        />
      </label>
      <label className="text-sm text-ash/80">
        Answers (one on each line, 2 to 6)
        <textarea
          name="options"
          required
          rows={4}
          placeholder={"Bonemass\nModer\nNot this week"}
          className={`${field} resize-y leading-relaxed`}
        />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pendingText="Starting...">Start poll</SubmitButton>
        {state && (
          <p role="status" className={`text-sm ${state.ok ? "text-emerald-400" : "text-red-bright"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
