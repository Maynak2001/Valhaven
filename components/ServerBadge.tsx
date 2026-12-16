"use client";

import { useEffect, useState } from "react";

type Info = { state: "online" | "offline" | "unknown"; players?: number };

// A small live pill for the navbar: green dot + players when the server is up,
// red when it is down. Looks again every minute while the tab is open, and
// shows nothing at all when the status is not known (server not set up).
export default function ServerBadge() {
  const [info, setInfo] = useState<Info | null>(null);

  useEffect(() => {
    let alive = true;
    async function look() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/server-status", { cache: "no-store" });
        if (res.ok && alive) setInfo((await res.json()) as Info);
      } catch {}
    }
    look();
    const id = setInterval(look, 60_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);

  if (!info || info.state === "unknown") return null;
  const up = info.state === "online";
  const n = info.players ?? 0;
  const label = up ? `Online · ${n} ${n === 1 ? "player" : "players"}` : "Offline";

  return (
    <span
      role="status"
      title={`Server: ${label}`}
      className="flex items-center gap-2 border border-paper/20 bg-black/40 px-2.5 py-1.5 font-display text-xs tracking-[0.15em] text-paper/85 backdrop-blur-sm"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {up && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${up ? "bg-emerald-400" : "bg-red-500"}`} />
      </span>
      <span className="hidden sm:inline">{label}</span>
      <span className="sm:hidden">{up ? n : "Off"}</span>
    </span>
  );
}
