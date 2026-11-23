"use client";

import { useActionState, useEffect, useRef } from "react";
import { clearAnnouncement, setAnnouncement } from "@/app/actions";
import LocalTime from "@/components/LocalTime";
import SubmitButton from "@/components/dashboard/SubmitButton";

const field =
  "mt-2 w-full border border-paper/20 bg-black/50 px-4 py-3 text-paper outline-none transition placeholder:text-ash/40 focus:border-red-bright";

// Pinned message at the top of the dashboard. Admins write and remove it.
export default function AnnouncementBanner({
  announcement,
  isAdmin,
}: {
  announcement: { text: string; by: string; at: number } | null;
  isAdmin: boolean;
}) {
  const [state, action] = useActionState(setAnnouncement, null);
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (state?.ok) details.current?.removeAttribute("open");
  }, [state]);

  if (!announcement && !isAdmin) return null;

  return (
    <div className="space-y-3">
      {announcement && (
        <div
          role="note"
          className="border border-amber-300/40 border-l-4 border-l-amber-300 bg-amber-300/[0.07] px-5 py-4 sm:px-6"
        >
          <p className="font-display text-xs tracking-[0.3em] text-amber-200">ANNOUNCEMENT</p>
          <p className="mt-2 whitespace-pre-line break-words text-paper">{announcement.text}</p>
          <p className="mt-3 text-xs text-ash/60">
            {announcement.by} · <LocalTime ms={announcement.at} style="short" />
          </p>
        </div>
      )}

      {isAdmin && (
        <details ref={details} className="panel group">
          <summary className="font-display cursor-pointer select-none px-5 py-3 text-sm tracking-[0.15em] text-ash/80 transition hover:text-paper">
            {announcement ? "Change or remove the announcement" : "Post an announcement"}
          </summary>
          <div className="border-t border-white/10 p-5">
            <form action={action}>
              <label className="text-sm text-ash/80">
                Message for the whole crew
                <textarea
                  name="text"
                  rows={3}
                  maxLength={500}
                  defaultValue={announcement?.text ?? ""}
                  placeholder="Server restarts at 9 pm tonight."
                  className={`${field} resize-y leading-relaxed`}
                />
              </label>
              <p className="mt-2 text-xs text-ash/50">
                Shows at the top of everyone&apos;s dashboard and is sent to the Discord channel.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <SubmitButton pendingText="Posting...">
                  {announcement ? "Update" : "Post"}
                </SubmitButton>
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
            {announcement && (
              <form action={clearAnnouncement} className="mt-4 border-t border-white/10 pt-4">
                <SubmitButton className="btn-ghost btn-sm" pendingText="...">
                  Remove it
                </SubmitButton>
              </form>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
