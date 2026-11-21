"use client";

import Image from "next/image";
import { useState } from "react";

type Member = { name: string; role: string; note: string; image?: string | null };

// Tabbed crew viewer, modelled on the "Explore / Build / Craft" slider of the
// official site: tab strip on top, framed picture left, text right.
export default function CrewTabs({ crew }: { crew: Member[] }) {
  const [i, setI] = useState(0);
  const m = crew[i];
  const prev = () => setI((i - 1 + crew.length) % crew.length);
  const next = () => setI((i + 1) % crew.length);

  return (
    <div>
      {/* Tab strip */}
      <div className="flex items-center justify-center gap-3 sm:gap-6">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous player"
          className="px-2 text-paper/60 hover:text-paper"
        >
          ◂
        </button>
        <div
          role="tablist"
          className="flex flex-wrap justify-center gap-x-5 gap-y-1 sm:gap-x-8"
        >
          {crew.map((c, idx) => (
            <button
              key={c.name}
              role="tab"
              aria-selected={idx === i}
              type="button"
              onClick={() => setI(idx)}
              className={`font-display text-lg tracking-[0.15em] transition sm:text-2xl ${
                idx === i ? "text-paper" : "text-paper/35 hover:text-paper/75"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={next}
          aria-label="Next player"
          className="px-2 text-paper/60 hover:text-paper"
        >
          ▸
        </button>
      </div>
      <div className="mx-auto mt-3 h-px max-w-3xl bg-gradient-to-r from-transparent via-paper/30 to-transparent" />

      {/* Slide */}
      <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
        <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-gradient-to-br from-[#1b2a2f] via-[#0e1719] to-black shadow-[0_24px_60px_rgba(0,0,0,0.7)] ring-1 ring-white/10">
          {m.image ? (
            <Image
              src={m.image}
              alt={m.name}
              fill
              sizes="(min-width: 1024px) 700px, 100vw"
              // Uploaded photos are already resized, and come from our own API.
              unoptimized={m.image.startsWith("/api/")}
              className="object-cover"
            />
          ) : (
            <span
              className="logo-silver select-none text-[12rem] leading-none sm:text-[16rem]"
              aria-hidden="true"
            >
              {m.name.trim()[0]?.toUpperCase()}
            </span>
          )}
          <span className="absolute bottom-4 left-5 text-xs uppercase tracking-[0.3em] text-paper/60">
            {String(i + 1).padStart(2, "0")} /{" "}
            {String(crew.length).padStart(2, "0")}
          </span>
        </div>

        <div>
          <p className="label">{m.role}</p>
          <h3 className="h-rune mt-4 text-6xl sm:text-7xl">{m.name}</h3>
          <p className="mt-6 max-w-md text-paper/80">{m.note}</p>
          <div className="mt-8 flex gap-3">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous player"
              className="btn-grey btn-sm"
            >
              ◂
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next player"
              className="btn-grey btn-sm"
            >
              ▸
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
