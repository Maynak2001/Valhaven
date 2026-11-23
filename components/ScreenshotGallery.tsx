"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { deleteScreenshot } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

export type Shot = {
  src: string;
  caption?: string;
  by?: string | null;
  id?: number; // set for pictures that crew uploaded
  canDelete?: boolean;
};

// Grid of screenshots. A click opens the picture big, with arrows to move on.
export default function ScreenshotGallery({ shots }: { shots: Shot[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);
  const s = shots[open];

  function show(i: number) {
    setOpen(i);
    dialog.current?.showModal();
  }
  function go(step: number) {
    setOpen((i) => (i + step + shots.length) % shots.length);
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-px bg-black sm:grid-cols-3 lg:grid-cols-4">
        {shots.map((x, i) => (
          <li key={x.src} className="group relative aspect-video overflow-hidden bg-[#0b1114]">
            <button
              type="button"
              onClick={() => show(i)}
              aria-label={x.caption ? `Open: ${x.caption}` : "Open screenshot"}
              className="absolute inset-0 block cursor-zoom-in"
            >
              <Image
                src={x.src}
                alt={x.caption ?? ""}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              {x.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-2 pt-8 text-left text-xs text-paper opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                  {x.caption}
                </span>
              )}
            </button>
            {x.canDelete && x.id !== undefined && (
              <form
                action={deleteScreenshot}
                className="absolute right-2 top-2 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
              >
                <input type="hidden" name="id" value={x.id} />
                <SubmitButton className="btn-grey btn-sm" pendingText="...">
                  Delete
                </SubmitButton>
              </form>
            )}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        aria-label="Screenshot"
        className="shot-dialog m-auto w-[min(72rem,96vw)] overflow-visible bg-transparent p-0 text-ash backdrop:bg-black/90 backdrop:backdrop-blur-sm"
      >
        {s && (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.src}
              alt={s.caption ?? ""}
              className="mx-auto block max-h-[80dvh] w-auto max-w-full border border-paper/15 object-contain shadow-[0_30px_80px_rgba(0,0,0,0.8)]"
            />
            <div className="mt-3 flex items-baseline justify-between gap-4 px-1 text-sm">
              <p className="min-w-0 break-words text-paper">
                {s.caption}
                {s.by ? <span className="text-ash/60">{s.caption ? " · " : ""}by {s.by}</span> : null}
              </p>
              <p className="shrink-0 text-xs tabular-nums text-ash/50">
                {open + 1} / {shots.length}
              </p>
            </div>
            {shots.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous screenshot"
                  className="boss-arrow left-2"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next screenshot"
                  className="boss-arrow right-2"
                >
                  ›
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="absolute right-2 top-2 flex h-10 w-10 cursor-pointer items-center justify-center border border-paper/20 bg-black/60 text-2xl leading-none text-paper backdrop-blur-sm transition hover:border-paper/60 hover:bg-black/80"
            >
              ×
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
