"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
export default function ScreenshotGallery({
  shots,
  layout = "grid",
}: {
  shots: Shot[];
  layout?: "grid" | "carousel";
}) {
  const track = useRef<HTMLUListElement>(null);
  const paused = useRef(false);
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

  function slide(dir: number) {
    const t = track.current;
    if (!t) return;
    const end = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
    if (dir > 0 && end) t.scrollTo({ left: 0, behavior: "smooth" });
    else t.scrollBy({ left: dir * t.clientWidth * 0.8, behavior: "smooth" });
  }

  // The carousel moves on its own until someone points at it.
  useEffect(() => {
    if (layout !== "carousel") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!paused.current && !document.hidden) slide(1);
    }, 4500);
    return () => clearInterval(id);
  }, [layout]);

  const carousel = layout === "carousel";

  return (
    <>
      {carousel && (
        <div
          className="relative"
          onMouseEnter={() => (paused.current = true)}
          onMouseLeave={() => (paused.current = false)}
          onFocus={() => (paused.current = true)}
          onBlur={() => (paused.current = false)}
        >
          <ul
            ref={track}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-6 pb-2 [scrollbar-width:none] sm:px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] [&::-webkit-scrollbar]:hidden"
          >
            {shots.map((x, i) => (
              <li
                key={x.src}
                className="group relative aspect-video w-[82%] shrink-0 snap-center overflow-hidden border border-paper/10 bg-[#150f09] sm:w-[46%] sm:snap-start lg:w-[31%]"
              >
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
                    sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 82vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  {x.caption && (
                    <span className="absolute inset-x-0 bottom-0 px-4 pb-3 text-left font-display text-sm tracking-wide text-paper">
                      {x.caption}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => slide(-1)} aria-label="Previous pictures" className="boss-arrow left-3">
            ‹
          </button>
          <button type="button" onClick={() => slide(1)} aria-label="Next pictures" className="boss-arrow right-3">
            ›
          </button>
        </div>
      )}
      {!carousel && (
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {shots.map((x, i) => {
          const hero = i === 0;
          return (
          <li
            key={x.src}
            className={`group relative overflow-hidden border border-red/25 bg-[#150f09] shadow-[0_14px_34px_rgba(0,0,0,0.5)] transition duration-500 hover:-translate-y-0.5 hover:border-red-bright/70 hover:shadow-[0_20px_50px_rgba(var(--accent-rgb),0.25)] ${hero ? "col-span-full aspect-[16/10] sm:aspect-[21/9]" : "aspect-[4/3]"}`}
          >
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
                sizes={hero ? "(min-width: 1152px) 1100px, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"}
                className="object-cover sepia-[.15] transition duration-700 group-hover:scale-105 group-hover:sepia-0"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/10" />
              <span className="pointer-events-none absolute inset-1.5 border border-red/0 transition group-hover:border-red/40" />
              {(x.caption || x.by) && (
                <span className={`absolute inset-x-0 bottom-0 text-left ${hero ? "p-5 sm:p-7" : "p-3"}`}>
                  {x.caption && (
                    <span className={`block font-serif italic leading-snug text-paper ${hero ? "text-2xl sm:text-3xl" : "line-clamp-2 text-base"}`}>
                      {x.caption}
                    </span>
                  )}
                  {x.by && (
                    <span className="mt-1 block font-display text-[0.65rem] tracking-[0.25em] text-red-bright/90">
                      {x.by}
                    </span>
                  )}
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
          );
        })}
      </ul>
      )}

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
