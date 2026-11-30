"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noop = () => () => {};

// "just now", "5 min ago", "3 h ago", "2 d ago"; it keeps counting by itself.
export default function TimeAgo({ ms }: { ms: number }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  if (!mounted) return <span suppressHydrationWarning />;
  const s = Math.max(0, Math.round((now - ms) / 1000));
  const text =
    s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : `${Math.floor(s / 86400)} d ago`;
  return <time dateTime={new Date(ms).toISOString()} title={new Date(ms).toLocaleString()}>{text}</time>;
}
