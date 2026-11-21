"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";

const KEY = "valhaven-splash-seen";
const SHOW_MS = 2600; // how long the splash stays before fading out
const FADE_MS = 700; // fade-out duration (keep in sync with .splash-out in globals.css)

// Full-screen intro shown once per browser session.
export default function Splash() {
  const [phase, setPhase] = useState<"show" | "out" | "gone">("show");

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {}
    if (seen) {
      setPhase("gone");
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const showFor = reduced ? 800 : SHOW_MS;

    document.documentElement.style.overflow = "hidden";
    const t1 = setTimeout(() => setPhase("out"), showFor);
    const t2 = setTimeout(() => {
      setPhase("gone");
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {}
    }, showFor + FADE_MS);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      document.documentElement.style.overflow = "";
    };
  }, []);

  // Release the scroll lock once the splash is gone.
  useEffect(() => {
    if (phase === "gone") document.documentElement.style.overflow = "";
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <div
      className={`splash ${phase === "out" ? "splash-out" : ""}`}
      role="status"
      aria-label={`Loading ${site.name}`}
    >
      <div className="splash-glow" aria-hidden="true" />
      <div className="relative flex w-full max-w-2xl flex-col items-center px-6">
        <Image
          src="/images/logo-valhaven.png"
          alt={site.name}
          width={2752}
          height={1536}
          priority
          sizes="(min-width: 768px) 640px, 90vw"
          className="splash-logo h-auto w-full drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
        />
        <div className="splash-bar mt-6" aria-hidden="true">
          <span />
        </div>
        <p className="splash-text font-display mt-5 text-xs tracking-[0.4em] text-ash/70">
          Entering the world…
        </p>
      </div>
    </div>
  );
}
