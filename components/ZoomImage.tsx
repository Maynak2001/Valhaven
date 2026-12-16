"use client";

import { useRef, useState } from "react";

// A picture you can zoom (wheel, double click, pinch, + / - buttons) and drag
// around once zoomed. When it is not zoomed, a swipe sideways calls onSwipe.
export default function ZoomImage({
  src,
  alt,
  onSwipe,
}: {
  src: string;
  alt: string;
  onSwipe: (dir: 1 | -1) => void;
}) {
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef({ x: 0, y: 0, vx: 0, vy: 0, dist: 0, vs: 1 });

  const setScale = (s: number) =>
    setView((v) => {
      const n = Math.min(5, Math.max(1, s));
      return n <= 1.02 ? { s: 1, x: 0, y: 0 } : { ...v, s: n };
    });

  const dist = () => {
    const [a, b] = [...pts.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  function down(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, dist: pts.current.size === 2 ? dist() : 0, vs: view.s };
  }

  function move(e: React.PointerEvent) {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2 && start.current.dist > 0) {
      setScale((start.current.vs * dist()) / start.current.dist);
    } else if (pts.current.size === 1 && view.s > 1) {
      setView((v) => ({ ...v, x: start.current.vx + e.clientX - start.current.x, y: start.current.vy + e.clientY - start.current.y }));
    }
  }

  function up(e: React.PointerEvent) {
    if (!pts.current.has(e.pointerId)) return;
    const wasSingle = pts.current.size === 1;
    pts.current.delete(e.pointerId);
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    if (wasSingle && view.s <= 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      onSwipe(dx < 0 ? 1 : -1);
    }
    // Pinch ended: let the remaining finger start a fresh pan.
    if (pts.current.size === 1) {
      const [p] = [...pts.current.values()];
      start.current = { ...start.current, x: p.x, y: p.y, vx: view.x, vy: view.y };
    }
  }

  const zoomed = view.s > 1;

  return (
    <div className="relative">
      <div
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={(e) => setScale(view.s * Math.exp(-e.deltaY * 0.002))}
        onDoubleClick={() => setScale(zoomed ? 1 : 2.5)}
        className={`mx-auto flex max-h-[78dvh] touch-none select-none justify-center overflow-hidden border border-paper/15 bg-black/40 shadow-[0_30px_80px_rgba(0,0,0,0.8)] ${
          zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}
          className="block max-h-[78dvh] w-auto max-w-full object-contain transition-transform duration-100"
        />
      </div>
      <div className="absolute bottom-2 left-2 flex border border-paper/20 bg-black/60 backdrop-blur-sm">
        <button type="button" onClick={() => setScale(view.s / 1.5)} aria-label="Zoom out" disabled={!zoomed} className="h-9 w-9 cursor-pointer text-xl leading-none text-paper transition hover:bg-white/10 disabled:cursor-default disabled:opacity-30">
          −
        </button>
        <button type="button" onClick={() => setScale(view.s * 1.5)} aria-label="Zoom in" className="h-9 w-9 cursor-pointer text-xl leading-none text-paper transition hover:bg-white/10">
          +
        </button>
      </div>
    </div>
  );
}
