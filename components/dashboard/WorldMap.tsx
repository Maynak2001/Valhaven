"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type MapPin = { n: string; x: number; z: number; t: number; by: string[] };

const GROUPS = [
  { key: "boss", label: "Bosses", color: "#e0523a", on: (t: number) => t === 9 },
  { key: "base", label: "Bases and beds", color: "#f2c35a", on: (t: number) => t === 1 || t === 5 },
  { key: "other", label: "Other markers", color: "#7cc4a4", on: (t: number) => ![9, 1, 5, 4].includes(t) },
] as const;

const groupOf = (t: number) => GROUPS.find((g) => g.on(t)) ?? GROUPS[2];

// Small drawings for the markers (24 x 24 box).
function Glyph({ k }: { k: string }) {
  switch (k) {
    case "boss": // skull
      return (
        <path d="M12 3.5c-4 0-7 2.8-7 6.6 0 2.3 1.1 3.9 2.6 4.9V18h2.2v-1.6h1.2V18h2.2v-1.6h1.2V18h2.2v-3c1.5-1 2.6-2.6 2.6-4.9 0-3.8-3-6.6-7-6.6zM9 12.6a1.6 1.6 0 110-3.2 1.6 1.6 0 010 3.2zm6 0a1.6 1.6 0 110-3.2 1.6 1.6 0 010 3.2z" fillRule="evenodd" />
      );
    case "base": // house
      return <path d="M12 4 3.5 11.2h2.3V19h4.4v-5h3.6v5h4.4v-7.8h2.3L12 4z" />;
    default: // diamond
      return <path d="M12 4l7 8-7 8-7-8 7-8z" />;
  }
}

function Marker({ g, boss, picked, label, left, top, scale, onClick }: {
  g: (typeof GROUPS)[number];
  boss: boolean;
  picked: boolean;
  label: string;
  left: number;
  top: number;
  scale: number;
  onClick: () => void;
}) {
  const size = boss ? 32 : 26;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="absolute flex cursor-pointer items-center justify-center rounded-full"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: size,
        height: size,
        zIndex: picked ? 30 : boss ? 10 : 1,
        transform: `translate(-50%, -50%) scale(${1 / scale})`,
        background: "#14100a",
        border: `2px solid ${picked ? "#fff" : g.color}`,
      }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill={g.color} aria-hidden="true">
        <Glyph k={g.key} />
      </svg>
    </button>
  );
}

// The world as a picture: the real terrain, covered by fog where nobody has been, with the crew's pins on top. Wheel or buttons to zoom, drag to move.
export default function WorldMap({ src, crewSrc, pins }: { src: string; crewSrc: string; pins: MapPin[] }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const [hide, setHide] = useState<Record<string, boolean>>({ boss: true, base: true, other: true });
  const [pick, setPick] = useState<MapPin | null>(null);
  const [crew, setCrew] = useState(false); // tint the explored area per crew member
  const [full, setFull] = useState(false); // fills the whole screen

  // Fullscreen: Esc leaves it, and the page behind stays still.
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [full]);

  // Keeps the picture covering the frame.
  const fit = (s: number, x: number, y: number) => {
    const w = box.current?.clientWidth ?? 0;
    return { s, x: Math.min(0, Math.max(w * (1 - s), x)), y: Math.min(0, Math.max(w * (1 - s), y)) };
  };

  function zoomAt(factor: number, cx?: number, cy?: number) {
    const w = box.current?.clientWidth ?? 0;
    setView((v) => {
      const s = Math.min(8, Math.max(1, v.s * factor));
      const px = cx ?? w / 2;
      const py = cy ?? w / 2;
      // keep the point under the cursor where it is
      return fit(s, px - ((px - v.x) / v.s) * s, py - ((py - v.y) / v.s) * s);
    });
  }

  // Width of the frame, so close markers can be joined into one bubble.
  const [bw, setBw] = useState(700);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBw(el.clientWidth || 700));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Markers closer than ~34 screen pixels become one numbered bubble.
  const items = useMemo(() => {
    const cell = 34 / (bw * view.s);
    const cells = new Map<string, MapPin[]>();
    for (const p of pins) {
      if (p.t === 4 || hide[groupOf(p.t).key]) continue; // deaths are never shown
      const nx = (p.x / 12 + 1024) / 2048;
      const ny = 1 - (p.z / 12 + 1024) / 2048;
      // bosses are never joined into a bubble
      const k = p.t === 9 ? `b${p.x},${p.z}` : `${Math.floor(nx / cell)},${Math.floor(ny / cell)}`;
      const list = cells.get(k);
      if (list) list.push(p);
      else cells.set(k, [p]);
    }
    return [...cells].map(([key, list]) => ({
      key,
      pins: list,
      left: (list.reduce((s, p) => s + (p.x / 12 + 1024) / 2048, 0) / list.length) * 100,
      top: (list.reduce((s, p) => s + 1 - (p.z / 12 + 1024) / 2048, 0) / list.length) * 100,
    }));
  }, [pins, hide, bw, view.s]);

  // React's onWheel is passive, so it cannot stop the page from scrolling.
  // A native listener that is not passive can.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // zoomAt only uses a ref and setState, so it is fine to run this once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={full ? "fixed inset-0 z-[100] overflow-y-auto bg-[#0b0805] p-3 sm:p-5" : ""}>
      <ul className="mb-4 flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <li key={g.key}>
            <button
              type="button"
              aria-pressed={!hide[g.key]}
              onClick={() => setHide((h) => ({ ...h, [g.key]: !h[g.key] }))}
              className={`flex cursor-pointer items-center gap-2 border px-3 py-1.5 font-display text-xs tracking-[0.15em] transition ${
                hide[g.key] ? "border-paper/15 text-paper/40" : "border-paper/30 text-paper"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: hide[g.key] ? "transparent" : g.color, border: `1px solid ${g.color}` }} />
              {g.label}
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            aria-pressed={crew}
            onClick={() => setCrew((c) => !c)}
            className={`flex cursor-pointer items-center gap-2 border px-3 py-1.5 font-display text-xs tracking-[0.15em] transition ${
              crew ? "border-paper/30 text-paper" : "border-paper/15 text-paper/40"
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: crew ? "conic-gradient(#e0523a, #4aa8e0, #7cc46a, #c97be0, #e0523a)" : "transparent", border: "1px solid #aaa" }}
            />
            Crew colours
          </button>
        </li>
        <li className="ml-auto">
          <button
            type="button"
            onClick={() => {
              setFull((f) => !f);
              setView({ s: 1, x: 0, y: 0 });
            }}
            className="flex cursor-pointer items-center gap-2 border border-paper/30 px-3 py-1.5 font-display text-xs tracking-[0.15em] text-paper transition hover:bg-white/10"
          >
            {full ? "Exit fullscreen" : "Fullscreen"}
          </button>
        </li>
      </ul>

      <div
        ref={box}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d) setView((v) => fit(v.s, d.vx + e.clientX - d.x, d.vy + e.clientY - d.y));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        className={`relative mx-auto aspect-square touch-none select-none overflow-hidden border border-red/30 bg-[radial-gradient(circle_at_50%_50%,#1d150c,#0b0805_75%)] shadow-[0_20px_60px_rgba(0,0,0,0.6)] ${
          full ? "w-[min(100%,calc(100dvh-150px))]" : "w-full max-w-3xl"
        } ${
          view.s > 1 ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        <div
          className="absolute inset-0 origin-top-left"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}
        >
          {/* the real terrain of the world (from the seed), 12 m per pixel like the game map */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/map/terrain.jpg" alt="" draggable={false} className="absolute inset-0 h-full w-full" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Fog over the parts of the world nobody has explored" draggable={false} className="absolute inset-0 h-full w-full [image-rendering:pixelated]" />
          {crew && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={crewSrc} alt="" draggable={false} className="absolute inset-0 h-full w-full [image-rendering:pixelated]" />
          )}
          {items.map((it) =>
            it.pins.length > 1 ? (
              <button
                key={it.key}
                type="button"
                aria-label={`${it.pins.length} markers, zoom in`}
                title={`${it.pins.length} markers, click to zoom in`}
                onClick={() => {
                  const w = box.current?.clientWidth ?? 0;
                  zoomAt(2.2, (it.left / 100) * w * view.s + view.x, (it.top / 100) * w * view.s + view.y);
                }}
                className="absolute z-[5] flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full border-2 border-[#fff3c4] bg-[#d9a937] font-display text-xs font-bold text-[#2a1c06]"
                style={{ left: `${it.left}%`, top: `${it.top}%`, transform: `translate(-50%, -50%) scale(${1 / view.s})` }}
              >
                {it.pins.length}
              </button>
            ) : (
              <Marker
                key={it.key}
                g={groupOf(it.pins[0].t)}
                boss={it.pins[0].t === 9}
                picked={pick === it.pins[0]}
                label={it.pins[0].n || groupOf(it.pins[0].t).label}
                left={it.left}
                top={it.top}
                scale={view.s}
                onClick={() => setPick(it.pins[0])}
              />
            ),
          )}
          {pick && !hide[groupOf(pick.t).key] && (
            <span
              className="pointer-events-none absolute z-40 whitespace-nowrap border border-red/50 bg-black/85 px-2.5 py-1 font-display text-xs tracking-wider text-paper"
              style={{
                left: `${((pick.x / 12 + 1024) / 2048) * 100}%`,
                top: `${(1 - (pick.z / 12 + 1024) / 2048) * 100}%`,
                transform: `translate(-50%, calc(-100% - ${22 / view.s}px)) scale(${1 / view.s})`,
                transformOrigin: "50% 100%",
              }}
            >
              {pick.n || groupOf(pick.t).label}
            </span>
          )}
        </div>

        <div className="absolute bottom-2 right-2 flex border border-paper/20 bg-black/60 backdrop-blur-sm">
          <button type="button" onClick={() => zoomAt(1 / 1.6)} aria-label="Zoom out" className="h-9 w-9 cursor-pointer text-xl text-paper hover:bg-white/10">
            −
          </button>
          <button type="button" onClick={() => zoomAt(1.6)} aria-label="Zoom in" className="h-9 w-9 cursor-pointer text-xl text-paper hover:bg-white/10">
            +
          </button>
          <button type="button" onClick={() => setView({ s: 1, x: 0, y: 0 })} aria-label="Reset" className="h-9 cursor-pointer px-2 text-xs text-paper hover:bg-white/10">
            Reset
          </button>
        </div>
      </div>

      <p className="mt-3 min-h-6 text-center font-serif text-xl italic text-paper/80">
        {pick ? (
          <>
            {pick.n || groupOf(pick.t).label}
            <span className="not-italic text-sm text-ash/60"> · by {pick.by.join(", ")}</span>
          </>
        ) : (
          <span className="text-ash/50">Choose a filter above to show markers, then tap one to see what it is.</span>
        )}
      </p>
    </div>
  );
}
