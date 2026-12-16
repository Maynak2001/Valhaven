"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteScreenshot, toggleLike } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";
import ZoomImage from "@/components/ZoomImage";
import { SHOT_TAGS, tagLabel } from "@/lib/screenshot-tags";

export type Shot = {
  src: string;
  thumb?: string; // small copy for grids, when there is one
  caption?: string;
  by?: string | null;
  id?: number; // set for pictures that crew uploaded
  canDelete?: boolean;
  tag?: string;
  likes?: number;
  liked?: boolean;
};

type Sort = "new" | "old" | "liked";

const PAGE = 24; // pictures shown at first, and added by each "Show more"

const chip = (on: boolean) =>
  `cursor-pointer border px-3 py-1.5 font-display text-xs tracking-[0.18em] transition ${
    on ? "border-red-bright bg-red/15 text-red-bright" : "border-paper/20 text-paper/70 hover:border-paper/50 hover:text-paper"
  }`;

// Grid of screenshots with albums, sorting and likes. A click opens the
// picture big (zoom, swipe, download). The carousel layout is the plain
// strip used on the home page.
export default function ScreenshotGallery({
  shots,
  layout = "grid",
  canLike = false,
}: {
  shots: Shot[];
  layout?: "grid" | "carousel";
  canLike?: boolean;
}) {
  const track = useRef<HTMLUListElement>(null);
  const paused = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);
  const [tag, setTag] = useState("");
  const [by, setBy] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const [shown, setShown] = useState(PAGE);
  const [likeMap, setLikeMap] = useState<Record<number, { liked: boolean; likes: number }>>({});
  const [, startTransition] = useTransition();
  const carousel = layout === "carousel";

  const likesOf = (x: Shot) => (x.id !== undefined ? likeMap[x.id]?.likes : undefined) ?? x.likes ?? 0;
  const likedOf = (x: Shot) => (x.id !== undefined ? likeMap[x.id]?.liked : undefined) ?? x.liked ?? false;

  const tagsHere = SHOT_TAGS.filter((t) => shots.some((x) => x.tag === t.key));
  const people = useMemo(() => [...new Set(shots.map((x) => x.by).filter((n): n is string => !!n))].sort(), [shots]);
  const anyLikes = canLike || shots.some((x) => (x.likes ?? 0) > 0);

  const view = useMemo(() => {
    if (carousel) return shots;
    const list = shots.filter((x) => (!tag || x.tag === tag) && (!by || x.by === by));
    const idx = new Map(shots.map((x, i) => [x, i]));
    const order = (a: Shot, b: Shot) => (idx.get(a) ?? 0) - (idx.get(b) ?? 0);
    if (sort === "old") return [...list].sort((a, b) => order(b, a));
    if (sort === "liked") {
      const n = (x: Shot) => (x.id !== undefined ? likeMap[x.id]?.likes : undefined) ?? x.likes ?? 0;
      return [...list].sort((a, b) => n(b) - n(a) || order(a, b));
    }
    return list;
  }, [shots, carousel, tag, by, sort, likeMap]);

  const s = view[open];

  function show(i: number) {
    setOpen(i);
    dialog.current?.showModal();
  }
  function go(step: number) {
    if (view.length) setOpen((i) => (i + step + view.length) % view.length);
  }

  function like(x: Shot) {
    if (!canLike || x.id === undefined) return;
    const id = x.id;
    const was = likedOf(x);
    const n = likesOf(x);
    setLikeMap((m) => ({ ...m, [id]: { liked: !was, likes: Math.max(0, n + (was ? -1 : 1)) } }));
    startTransition(async () => {
      const r = await toggleLike(id);
      if (r) setLikeMap((m) => ({ ...m, [id]: r }));
    });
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
    if (!carousel) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!paused.current && !document.hidden) slide(1);
    }, 4500);
    return () => clearInterval(id);
  }, [carousel]);

  const heart = (x: Shot, big = false) => {
    const n = likesOf(x);
    const on = likedOf(x);
    if (x.id === undefined || (!canLike && n === 0)) return null;
    const cls = `flex items-center gap-1.5 border border-paper/20 bg-black/65 backdrop-blur-sm transition ${big ? "px-3 py-2 text-sm" : "px-2 py-1 text-xs"} ${
      on ? "text-red-bright" : "text-paper/80"
    }`;
    const icon = (
      <svg viewBox="0 0 24 24" className={big ? "h-4 w-4" : "h-3.5 w-3.5"} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
    );
    return canLike ? (
      <button type="button" onClick={() => like(x)} aria-pressed={on} aria-label={on ? "Remove like" : "Like"} className={`${cls} cursor-pointer hover:border-red-bright/70`}>
        {icon}
        <span className="tabular-nums">{n}</span>
      </button>
    ) : (
      <span className={cls} aria-label={`${n} likes`}>
        {icon}
        <span className="tabular-nums">{n}</span>
      </span>
    );
  };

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
                    src={x.thumb ?? x.src}
                    unoptimized={!!x.thumb}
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

      {!carousel && shots.length > 1 && (tagsHere.length > 0 || people.length > 1 || anyLikes) && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {tagsHere.length > 0 && (
            <>
              <button type="button" onClick={() => { setTag(""); setShown(PAGE); }} className={chip(tag === "")}>
                All
              </button>
              {tagsHere.map((t) => (
                <button key={t.key} type="button" onClick={() => { setTag(tag === t.key ? "" : t.key); setShown(PAGE); }} className={chip(tag === t.key)}>
                  {t.label}
                </button>
              ))}
            </>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {people.length > 1 && (
              <select
                value={by}
                onChange={(e) => {
                  setBy(e.target.value);
                  setShown(PAGE);
                }}
                aria-label="Show pictures by"
                className="cursor-pointer border border-paper/20 bg-black/60 px-3 py-2 text-sm text-paper outline-none focus:border-red-bright"
              >
                <option value="">Everyone</option>
                {people.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            )}
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as Sort);
                setShown(PAGE);
              }}
              aria-label="Sort pictures"
              className="cursor-pointer border border-paper/20 bg-black/60 px-3 py-2 text-sm text-paper outline-none focus:border-red-bright"
            >
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              {anyLikes && <option value="liked">Most liked</option>}
            </select>
          </div>
        </div>
      )}

      {!carousel && view.length === 0 && (
        <p className="border border-paper/10 bg-black/30 px-5 py-10 text-center font-serif text-xl italic text-ash/70">
          Nothing here yet for this filter.
        </p>
      )}

      {!carousel && view.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {view.slice(0, shown).map((x, i) => {
            const hero = i === 0;
            const label = tagLabel(x.tag);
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
                    src={hero ? x.src : (x.thumb ?? x.src)}
                    unoptimized={!!x.thumb}
                    alt={x.caption ?? ""}
                    fill
                    sizes={hero ? "(min-width: 1152px) 1100px, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"}
                    className="object-cover sepia-[.15] transition duration-700 group-hover:scale-105 group-hover:sepia-0"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/10" />
                  <span className="pointer-events-none absolute inset-1.5 border border-red/0 transition group-hover:border-red/40" />
                  {(x.caption || x.by || label) && (
                    <span className={`absolute inset-x-0 bottom-0 text-left ${hero ? "p-5 sm:p-7" : "p-3"}`}>
                      {x.caption && (
                        <span className={`block font-serif italic leading-snug text-paper ${hero ? "text-2xl sm:text-3xl" : "line-clamp-2 text-base"}`}>
                          {x.caption}
                        </span>
                      )}
                      <span className="mt-1 block font-display text-[0.65rem] tracking-[0.25em] text-red-bright/90">
                        {[x.by, label].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  )}
                </button>
                {x.id !== undefined && <div className="absolute left-2 top-2">{heart(x)}</div>}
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

      {!carousel && view.length > shown && (
        <div className="mt-8 text-center">
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="btn-grey">
            Show more ({view.length - shown} left)
          </button>
        </div>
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
            <ZoomImage key={s.src} src={s.src} alt={s.caption ?? ""} onSwipe={(d) => go(d)} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1 text-sm">
              <p className="min-w-0 break-words text-paper">
                {s.caption}
                {s.by ? <span className="text-ash/60">{s.caption ? " · " : ""}by {s.by}</span> : null}
                {tagLabel(s.tag) ? <span className="ml-2 border border-red/40 px-2 py-0.5 font-display text-[0.65rem] tracking-[0.2em] text-red-bright">{tagLabel(s.tag)}</span> : null}
              </p>
              <div className="flex shrink-0 items-center gap-3">
                {heart(s, true)}
                <a
                  href={s.src}
                  download={s.id !== undefined ? `valhaven-${s.id}.jpg` : s.src.split("/").pop()}
                  className="flex items-center gap-1.5 border border-paper/20 bg-black/65 px-3 py-2 text-sm text-paper/80 transition hover:border-paper/60 hover:text-paper"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
                  </svg>
                  Download
                </a>
                <p className="text-xs tabular-nums text-ash/50">
                  {open + 1} / {view.length}
                </p>
              </div>
            </div>
            {view.length > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label="Previous screenshot" className="boss-arrow left-2">
                  ‹
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Next screenshot" className="boss-arrow right-2">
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
