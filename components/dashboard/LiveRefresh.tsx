"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Keeps a page up to date without a reload. Every few seconds (only while the
// tab is open and in view) it asks whether anyone's skills were synced; when
// something changed it re-reads the page's data. Scroll position and open
// cards stay as they are.
export default function LiveRefresh({ everyMs = 8000 }: { everyMs?: number }) {
  const router = useRouter();
  const last = useRef<string | null>(null);
  const [state, setState] = useState<"live" | "offline">("live");
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      if (stop) return;
      if (!document.hidden) {
        try {
          const res = await fetch("/api/skills/version", { cache: "no-store" });
          if (!res.ok) throw new Error(String(res.status));
          const j = await res.json();
          const sig = `${j.v}:${j.n}`;
          if (last.current !== null && sig !== last.current) {
            router.refresh();
            setFlash(true);
            setTimeout(() => setFlash(false), 2500);
          }
          last.current = sig;
          setState("live");
        } catch {
          setState("offline");
        }
      }
      timer = setTimeout(check, everyMs);
    }
    check();
    const onVisible = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        check();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, everyMs]);

  return (
    <p
      className="mb-6 inline-flex items-center gap-2 border border-paper/15 bg-black/40 px-3 py-1 text-xs text-ash/70"
      role="status"
    >
      <span
        className={`h-2 w-2 rounded-full ${state === "live" ? "bg-emerald-400" : "bg-amber-400"} ${flash ? "animate-ping" : ""}`}
        aria-hidden="true"
      />
      {state === "offline" ? "Connection lost, retrying" : flash ? "Skills updated" : "Live: skills update by themselves"}
    </p>
  );
}
