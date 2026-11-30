"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Member = { name: string; role: string; note: string; image?: string | null };

// The crew as tall portrait panels in one row. The one you point at opens up
// wide and shows the name, role and note; the others stay as slim strips with
// the name written upright. On a phone they are plain two-column cards.
export default function CrewGrid({ crew }: { crew: Member[] }) {
  const [active, setActive] = useState(0);
  const paused = useRef(false);

  // On a wide screen the panels open one after another by themselves. It
  // stops while someone points at them, and when the tab is not in view.
  useEffect(() => {
    if (crew.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const id = setInterval(() => {
      if (paused.current || document.hidden || !wide.matches) return;
      setActive((i) => (i + 1) % crew.length);
    }, 3500);
    return () => clearInterval(id);
  }, [crew.length]);

  return (
    <ul
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex lg:h-[32rem] lg:gap-3">
      {crew.map((m, i) => {
        const on = i === active;
        return (
          <li
            key={m.name}
            tabIndex={0}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            style={{ flexGrow: on ? 4 : 1, flexBasis: 0 }}
            className={`group relative aspect-[3/4] min-w-0 cursor-pointer overflow-hidden border bg-[#150f09] transition-[flex-grow,border-color,box-shadow] duration-700 ease-out lg:aspect-auto ${
              on
                ? "border-red-bright/80 shadow-[0_20px_60px_rgba(var(--accent-rgb),0.3)]"
                : "border-red/30 shadow-[0_14px_34px_rgba(0,0,0,0.5)]"
            }`}
          >
            {m.image ? (
              <Image
                src={m.image}
                alt={m.name}
                fill
                sizes="(min-width: 1024px) 560px, (min-width: 640px) 33vw, 50vw"
                unoptimized={m.image.startsWith("/api/")}
                className={`object-cover transition duration-700 ${
                  on ? "scale-100" : "lg:scale-110 lg:grayscale lg:sepia-[.3]"
                }`}
              />
            ) : (
              <span
                className="absolute inset-0 flex select-none items-center justify-center bg-gradient-to-b from-[#3a2a17] via-[#241a0e] to-[#120d08] font-display text-8xl leading-none text-red-bright/80"
                aria-hidden="true"
              >
                {m.name.trim()[0]?.toUpperCase()}
              </span>
            )}
            <div
              className={`absolute inset-0 bg-gradient-to-t transition-opacity duration-700 ${
                on ? "from-black/90 via-black/25 to-transparent" : "from-black/90 via-black/40 to-black/10"
              }`}
            />

            <span className="absolute left-3 top-3 font-display text-sm tracking-[0.2em] text-red-bright/90">
              {String(i + 1).padStart(2, "0")}
            </span>

            {/* Full text: always on a phone, only on the open panel on a wide screen */}
            <div
              className={`absolute inset-x-0 bottom-0 p-4 transition-all duration-500 sm:p-5 lg:p-7 ${
                on ? "lg:translate-y-0 lg:opacity-100 lg:delay-200" : "lg:translate-y-3 lg:opacity-0"
              }`}
            >
              <p className="inline-block border-y border-red/60 px-3 py-0.5 font-display text-[0.65rem] tracking-[0.35em] text-red-bright">
                {m.role}
              </p>
              <h3 className="h-rune mt-3 break-words text-3xl sm:text-4xl lg:text-5xl">{m.name}</h3>
              <p className="mt-2 line-clamp-2 max-w-md font-serif text-lg italic leading-snug text-paper/80 lg:line-clamp-4">
                {m.note}
              </p>
            </div>

            {/* Slim strip: the name upright (wide screens only) */}
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-5 hidden justify-center transition-opacity duration-500 lg:flex ${
                on ? "opacity-0" : "opacity-100 delay-200"
              }`}
              aria-hidden="true"
            >
              <span className="h-rune max-h-[22rem] truncate text-3xl [writing-mode:vertical-rl] [transform:rotate(180deg)]">
                {m.name}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
