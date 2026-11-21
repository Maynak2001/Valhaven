"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export type BossCard = {
  name: string;
  biome: string;
  defeated: boolean;
  note: string | null;
  about: string;
  power?: string;
  summon?: string;
  reward?: string;
  tip?: string;
  image: string | null;
};

function Art({
  b,
  i,
  sizes,
  focus = "50% 50%",
}: {
  b: BossCard;
  i: number;
  sizes: string;
  focus?: string; // which part of the picture stays in view when it is cropped
}) {
  return b.image ? (
    <Image
      src={b.image}
      alt={b.name}
      fill
      sizes={sizes}
      style={{ objectPosition: focus }}
      className={`object-cover ${b.defeated ? "" : "grayscale"}`}
    />
  ) : (
    <span
      className="font-display absolute inset-0 flex items-center justify-center text-8xl font-light text-paper/10"
      aria-hidden="true"
    >
      {String(i + 1).padStart(2, "0")}
    </span>
  );
}

// The boss cards. Clicking one opens a pop-up (a native <dialog>, so Esc,
// focus and the backdrop all work) with what we know about that boss.
export default function BossCards({ bosses }: { bosses: BossCard[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);
  const b = bosses[open];

  function show(i: number) {
    setOpen(i);
    dialog.current?.showModal();
  }

  function go(step: number) {
    setOpen((i) => (i + step + bosses.length) % bosses.length);
    dialog.current?.lastElementChild?.scrollTo({ top: 0 });
  }

  return (
    <>
      <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {bosses.map((boss, i) => (
          <li key={boss.name} className="card flex flex-col overflow-hidden">
            <button
              type="button"
              onClick={() => show(i)}
              aria-haspopup="dialog"
              aria-label={`${boss.name}: open details`}
              className="flex flex-1 cursor-pointer flex-col text-left"
            >
              <div className="relative h-36 w-full bg-gradient-to-br from-[#16303a] via-[#0b1518] to-black sm:h-44">
                <Art b={boss} i={i} sizes="(min-width: 1024px) 380px, 100vw" />
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <p className="font-display text-xs tracking-[0.25em] text-ash/60">
                  {boss.biome}
                </p>
                <h3 className="font-display mt-2 text-2xl font-light tracking-wide text-paper">
                  {boss.name}
                </h3>
                <p
                  className={`font-display mt-1 text-sm tracking-[0.15em] ${
                    boss.defeated ? "text-paper" : "text-red-bright"
                  }`}
                >
                  {boss.defeated ? "Defeated" : "Still alive"}
                </p>
                <p className="mt-3 flex-1 text-sm">
                  {boss.defeated
                    ? boss.note
                      ? `“${boss.note}”`
                      : "Down for good. The trophy is on the wall."
                    : "Not defeated yet. We are working on it."}
                </p>
                <p className="font-display mt-4 text-xs tracking-[0.2em] text-ash/50">
                  Tap for details
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClick={(e) => {
          // A click on the dark area outside the box lands on the dialog itself.
          if (e.target === dialog.current) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        aria-label={`${b.name} details`}
        className="boss-dialog m-auto overflow-y-auto border border-paper/15 bg-[#0d1113] p-0 text-ash shadow-[0_30px_80px_rgba(0,0,0,0.8)] backdrop:bg-black/80 backdrop:backdrop-blur-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* Hero: the picture on its own, nothing written over it. */}
        <div className="boss-hero relative w-full bg-gradient-to-br from-[#16303a] via-[#0b1518] to-black">
          <Art b={b} i={open} sizes="896px" focus="50% 0%" />
          <div className="boss-fade absolute inset-0" />
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-10 w-10 cursor-pointer items-center justify-center border border-paper/20 bg-black/60 text-2xl leading-none text-paper backdrop-blur-sm transition hover:border-paper/60 hover:bg-black/80"
          >
            ×
          </button>
          {/* Floating arrows: previous / next boss without closing. */}
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={`Previous boss: ${bosses[(open - 1 + bosses.length) % bosses.length].name}`}
            className="boss-arrow left-3"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={`Next boss: ${bosses[(open + 1) % bosses.length].name}`}
            className="boss-arrow right-3"
          >
            ›
          </button>
        </div>

        <div className="space-y-6 px-6 pb-6 pt-5 sm:px-10 sm:pb-8">
          <div>
            <p className="font-display text-xs tracking-[0.3em] text-ash/70">{b.biome}</p>
            <h3 className="font-display mt-1 text-4xl font-light tracking-wide text-paper">
              {b.name}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`font-display inline-flex items-center gap-2 border px-3 py-1 text-xs tracking-[0.2em] ${
                b.defeated
                  ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                  : "border-red-bright/50 bg-red-bright/10 text-red-bright"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${b.defeated ? "bg-emerald-400" : "bg-red-bright"}`}
                aria-hidden="true"
              />
              {b.defeated ? "DEFEATED" : "STILL ALIVE"}
            </span>
            {b.defeated && b.note && (
              <p className="text-sm italic text-paper/80">“{b.note}”</p>
            )}
          </div>

          <p className="text-[0.95rem] leading-relaxed text-ash">{b.about}</p>

          <div className="space-y-3">
            {(
              [
                ["Forsaken power", "⚡", b.power],
                ["How to summon", "⚔", b.summon],
                ["Reward", "◈", b.reward],
                ["Tip", "✦", b.tip],
              ] as const
            ).map(
              ([label, icon, text]) =>
                text && (
                  <div
                    key={label}
                    className="flex gap-4 border border-white/5 border-l-red-bright/70 bg-white/[0.03] px-4 py-3 [border-left-width:3px]"
                  >
                    <span className="mt-0.5 w-5 shrink-0 text-center text-red-bright" aria-hidden="true">
                      {icon}
                    </span>
                    <div>
                      <p className="font-display text-xs tracking-[0.25em] text-paper/70">
                        {label.toUpperCase()}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ash">{text}</p>
                    </div>
                  </div>
                ),
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
