"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

type Sample = [number, number, number]; // time in ms, 1 if the server was up, players

const MIN = 60_000;
const H = 60 * MIN;
const DAY = 24 * H;
const RANGES = [
  { id: "6h", label: "6 hours", ms: 6 * H, step: 15 * MIN },
  { id: "24h", label: "24 hours", ms: DAY, step: 30 * MIN },
  { id: "7d", label: "7 days", ms: 7 * DAY, step: 3 * H },
  { id: "30d", label: "30 days", ms: 30 * DAY, step: 12 * H },
] as const;
type RangeId = (typeof RANGES)[number]["id"];

type Bucket = { from: number; to: number; n: number; up: number; max: number; avg: number };

function bucketize(samples: Sample[], start: number, step: number, count: number): Bucket[] {
  const b = Array.from({ length: count }, (_, i) => ({
    from: start + i * step,
    to: start + (i + 1) * step,
    n: 0,
    up: 0,
    max: 0,
    sum: 0,
  }));
  for (const [at, up, players] of samples) {
    const i = Math.floor((at - start) / step);
    if (i < 0 || i >= count) continue;
    b[i].n++;
    b[i].up += up;
    if (up) {
      b[i].max = Math.max(b[i].max, players);
      b[i].sum += players;
    }
  }
  return b.map((x) => ({ from: x.from, to: x.to, n: x.n, up: x.up, max: x.max, avg: x.up ? x.sum / x.up : 0 }));
}

type Incident = { start: number; end: number | null };
function findIncidents(samples: Sample[]): Incident[] {
  const out: Incident[] = [];
  let start: number | null = null;
  for (const [at, up] of samples) {
    if (!up && start === null) start = at;
    if (up && start !== null) {
      out.push({ start, end: at });
      start = null;
    }
  }
  if (start !== null) out.push({ start, end: null });
  return out;
}

const tone = (b: Bucket) =>
  b.n === 0 ? "none" : b.up === b.n ? "up" : b.up === 0 ? "down" : "partial";
const TONE_STRIP = { none: "bg-white/10", up: "bg-emerald-400", partial: "bg-amber-300", down: "bg-red-bright" };
const TONE_BAR = { none: "", up: "bg-emerald-500/80", partial: "bg-amber-300/80", down: "" };
const TONE_TEXT = { none: "No data", up: "Online", partial: "Went down for a while", down: "Offline" };

const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const day = (ms: number) => new Date(ms).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
const stamp = (ms: number) => `${day(ms)}, ${time(ms)}`;
function duration(ms: number) {
  if (ms < 90 * MIN) return `${Math.max(1, Math.round(ms / MIN))} min`;
  if (ms < 2 * DAY) return `${Math.round((ms / H) * 10) / 10} h`;
  return `${Math.round((ms / DAY) * 10) / 10} days`;
}
const hourLabel = (h: number) => (h === 0 ? "12 am" : h < 12 ? `${h} am` : h === 12 ? "12 pm" : `${h - 12} pm`);

export default function UptimeChartLive({
  initialNow,
  initialSamples,
}: {
  initialNow: number;
  initialSamples: Sample[];
}) {
  const [samples, setSamples] = useState<Sample[]>(initialSamples);
  const [now, setNow] = useState(initialNow);
  const [range, setRange] = useState<RangeId>("24h");
  const [hover, setHover] = useState<number | null>(null);
  // Times are shown in the viewer's own zone, so they are drawn after the page loads.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  // Keep the chart live: ask for newer samples every minute, and when the tab comes back.
  const lastAt = useRef(0);
  useEffect(() => {
    lastAt.current = samples.length ? samples[samples.length - 1][0] : 0;
  }, [samples]);
  useEffect(() => {
    let stopped = false;
    async function refresh() {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/server-history?since=${lastAt.current}`, { cache: "no-store" });
        if (!res.ok || stopped) return;
        const json = (await res.json()) as { now: number; samples: Sample[] };
        setNow(json.now);
        if (json.samples.length) {
          setSamples((prev) => {
            const last = prev.length ? prev[prev.length - 1][0] : 0;
            const add = json.samples.filter((s) => s[0] > last);
            return add.length ? [...prev, ...add].slice(-12000) : prev;
          });
        }
      } catch {
        // offline for a moment: try again next time
      }
    }
    const timer = setInterval(refresh, MIN);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const cfg = RANGES.find((r) => r.id === range)!;
  const count = cfg.ms / cfg.step;
  const start = now - cfg.ms;

  const v = useMemo(() => {
    const win = samples.filter((s) => s[0] >= start);
    const buckets = bucketize(win, start, cfg.step, count);
    let upN = 0;
    let onlineSum = 0;
    let peak = 0;
    let peakAt = 0;
    for (const [at, up, players] of win) {
      upN += up;
      if (up) {
        onlineSum += players;
        if (players > peak) {
          peak = players;
          peakAt = at;
        }
      }
    }
    const incidents = findIncidents(samples)
      .filter((i) => (i.end ?? now) >= start)
      .reverse();
    const last = samples[samples.length - 1];
    let since = last ? last[0] : 0;
    for (let i = samples.length - 1; i >= 0 && samples[i][1] === last?.[1]; i--) since = samples[i][0];
    const hours = Array.from({ length: 24 }, () => ({ sum: 0, n: 0 }));
    for (const [at, , players] of samples) {
      const h = new Date(at).getHours();
      hours[h].sum += players;
      hours[h].n++;
    }
    return {
      win,
      buckets,
      uptime: win.length ? (upN / win.length) * 100 : null,
      upN,
      peak,
      peakAt,
      avg: upN ? onlineSum / upN : 0,
      incidents,
      longest: Math.max(0, ...incidents.map((i) => (i.end ?? now) - i.start)),
      last,
      since,
      first: samples.length ? samples[0][0] : 0,
      hours: hours.map((h) => (h.n ? h.sum / h.n : 0)),
    };
  }, [samples, now, start, cfg.step, count]);

  const scale = Math.max(4, Math.ceil(v.peak / 2) * 2);
  const stale = !v.last || now - v.last[0] > 25 * MIN;
  const hoverBucket = hover === null ? null : v.buckets[hover];
  const hourMax = Math.max(0.01, ...v.hours);
  const busiest = v.hours.indexOf(Math.max(...v.hours));
  const young = v.win.length < 6;
  const ticks = [0, 0.25, 0.5, 0.75].map((f) => v.buckets[Math.floor(f * count)].from);
  const tickLabel = (ms: number) =>
    range === "6h" || range === "24h"
      ? new Date(ms).toLocaleTimeString([], { hour: "numeric" })
      : new Date(ms).toLocaleDateString([], { day: "numeric", month: "short" });

  const cards: { label: string; value: string; sub: string; tone?: string }[] = [
    {
      label: "Now",
      value: !v.last || stale ? "No recent check" : v.last[1] ? "Online" : "Offline",
      sub:
        !mounted || !v.last
          ? " "
          : stale
            ? `last check ${stamp(v.last[0])}`
            : `${v.last[1] ? `${v.last[2]} on · ` : ""}for ${duration(now - v.since)}`,
      tone: !v.last || stale ? "text-ash/70" : v.last[1] ? "text-emerald-300" : "text-red-bright",
    },
    {
      label: `Uptime (${cfg.label})`,
      value: v.uptime === null ? "-" : `${Math.round(v.uptime * 10) / 10}%`,
      sub: v.win.length ? `${v.upN} of ${v.win.length} checks up` : "no checks yet",
    },
    {
      label: "Most players",
      value: v.peak > 0 ? String(v.peak) : "-",
      sub: mounted && v.peak > 0 ? stamp(v.peakAt) : " ",
    },
    {
      label: "Average players",
      value: v.upN ? (Math.round(v.avg * 10) / 10).toString() : "-",
      sub: "while online",
    },
    {
      label: "Outages",
      value: String(v.incidents.length),
      sub: v.incidents.length ? `longest ${duration(v.longest)}` : "none",
      tone: v.incidents.length ? "text-amber-200" : "text-emerald-300",
    },
  ];

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">
          <p className="font-display text-lg tracking-[0.1em] text-paper">Server history</p>
          <span className="flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.2em] text-ash/50">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
            Live
          </span>
        </div>
        <div role="tablist" className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={range === r.id}
              onClick={() => {
                setRange(r.id);
                setHover(null);
              }}
              className={`${range === r.id ? "btn-red" : "btn-grey"} btn-sm`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="border border-white/10 bg-white/[0.02] p-3">
            <dt className="text-[0.65rem] uppercase tracking-[0.2em] text-ash/50">{c.label}</dt>
            <dd className={`font-display mt-1 text-2xl ${c.tone ?? "text-paper"}`}>{c.value}</dd>
            <p className="mt-0.5 min-h-4 truncate text-xs text-ash/50">{c.sub}</p>
          </div>
        ))}
      </dl>

      {/* chart */}
      <div className="mt-6 grid grid-cols-[1.5rem_1fr] gap-x-2">
        <div className="relative mt-5 h-40 text-right text-[0.65rem] tabular-nums text-ash/40" aria-hidden="true">
          <span className="absolute right-0 top-0 -translate-y-1/2">{scale}</span>
          <span className="absolute right-0 top-1/2 -translate-y-1/2">{scale / 2}</span>
          <span className="absolute bottom-0 right-0 translate-y-1/2">0</span>
        </div>
        <div>
          <div
            className="relative touch-pan-y select-none"
            role="img"
            aria-label={`Server history, last ${cfg.label}: ${v.uptime === null ? "no data" : `${Math.round(v.uptime * 10) / 10}% uptime`}`}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setHover(Math.min(count - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * count))));
            }}
            onPointerLeave={() => setHover(null)}
          >
            <div className="flex h-3 gap-[2px]">
              {v.buckets.map((b) => (
                <span key={b.from} className={`min-w-0 flex-1 ${TONE_STRIP[tone(b)]}`} />
              ))}
            </div>
            <div className="relative mt-2 flex h-40 items-end gap-[2px]">
              <span className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-white/10" />
              <span className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-white/10" />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-white/15" />
              {v.buckets.map((b) => {
                const t = tone(b);
                return (
                  <span key={b.from} className="relative flex h-full min-w-0 flex-1 items-end">
                    {t === "down" ? (
                      <span className="h-1.5 w-full bg-red-bright/70" />
                    ) : (
                      b.max > 0 && (
                        <span
                          className={`w-full ${TONE_BAR[t]}`}
                          style={{ height: `${Math.max(5, (b.max / scale) * 100)}%` }}
                        />
                      )
                    )}
                  </span>
                );
              })}
            </div>

            {hover !== null && hoverBucket && (
              <>
                <span
                  className="pointer-events-none absolute inset-y-0 bg-white/[0.07]"
                  style={{ left: `${(hover / count) * 100}%`, width: `${100 / count}%` }}
                />
                {mounted && (
                  <div
                    className="pointer-events-none absolute top-6 z-10 w-max max-w-[16rem] border border-white/15 bg-[#0b1012] px-3 py-2 text-xs shadow-xl"
                    style={{
                      left: `${Math.min(86, Math.max(14, ((hover + 0.5) / count) * 100))}%`,
                      transform: "translateX(-50%)",
                    }}
                  >
                    <p className="text-ash/60">
                      {cfg.step >= DAY / 2
                        ? `${day(hoverBucket.from)} ${time(hoverBucket.from)} – ${time(hoverBucket.to)}`
                        : `${day(hoverBucket.from)}, ${time(hoverBucket.from)} – ${time(hoverBucket.to)}`}
                    </p>
                    <p
                      className={`mt-1 font-display text-sm ${
                        tone(hoverBucket) === "up"
                          ? "text-emerald-300"
                          : tone(hoverBucket) === "down"
                            ? "text-red-bright"
                            : tone(hoverBucket) === "partial"
                              ? "text-amber-200"
                              : "text-ash/60"
                      }`}
                    >
                      {TONE_TEXT[tone(hoverBucket)]}
                    </p>
                    {hoverBucket.max > 0 && (
                      <p className="mt-0.5 text-paper">
                        {hoverBucket.max} {hoverBucket.max === 1 ? "player" : "players"} at most
                        {hoverBucket.avg > 0 && `, ${Math.round(hoverBucket.avg * 10) / 10} on average`}
                      </p>
                    )}
                    {hoverBucket.n > 0 && (
                      <p className="mt-0.5 text-ash/50">
                        {hoverBucket.up} of {hoverBucket.n} checks up
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-2 flex justify-between text-[0.65rem] uppercase tracking-[0.15em] text-ash/40">
            {mounted ? (
              <>
                {ticks.map((t) => (
                  <span key={t}>{tickLabel(t)}</span>
                ))}
                <span>now</span>
              </>
            ) : (
              <span>&nbsp;</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.7rem] text-ash/60">
        {(["up", "partial", "down", "none"] as const).map((t) => (
          <span key={t} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 ${TONE_STRIP[t]}`} aria-hidden="true" />
            {t === "up" ? "Online" : t === "partial" ? "Went down" : t === "down" ? "Offline" : "No data"}
          </span>
        ))}
        <span className="text-ash/40">Bars show how many players were on.</span>
      </div>
      {(young || (mounted && v.first > start + cfg.step * 2)) && (
        <p className="mt-3 text-xs text-ash/50">
          {young
            ? "Just started collecting. The chart fills up as the server is checked."
            : `History starts ${stamp(v.first)}.`}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-ash/60">Outages</p>
          {v.incidents.length === 0 ? (
            <p className="border border-emerald-400/20 bg-emerald-400/[0.05] px-4 py-3 text-sm text-emerald-300">
              No outages in the last {cfg.label}.
            </p>
          ) : (
            <ul className="divide-y divide-white/10 border border-white/10">
              {v.incidents.slice(0, 5).map((i) => (
                <li key={i.start} className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm">
                  <span className="text-ash/90">{mounted ? stamp(i.start) : " "}</span>
                  <span className={i.end === null ? "text-red-bright" : "text-amber-200"}>
                    {i.end === null ? `ongoing, ${duration(now - i.start)}` : `about ${duration(i.end - i.start)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-ash/60">
            Busiest hours <span className="normal-case tracking-normal text-ash/40">(your time, average players)</span>
          </p>
          <div className="flex h-24 items-end gap-[3px]" aria-hidden="true">
            {mounted &&
              v.hours.map((avg, h) => (
                <span
                  key={h}
                  title={`${hourLabel(h)}: ${Math.round(avg * 10) / 10} players on average`}
                  className={`min-w-0 flex-1 ${h === busiest && avg > 0 ? "bg-amber-300/90" : "bg-emerald-500/60"}`}
                  style={{ height: `${avg > 0 ? Math.max(6, (avg / hourMax) * 100) : 3}%` }}
                />
              ))}
          </div>
          <div className="relative mt-1 h-4 text-[0.65rem] uppercase tracking-[0.15em] text-ash/40" aria-hidden="true">
            {[0, 6, 12, 18].map((h) => (
              <span
                key={h}
                className="absolute top-0 whitespace-nowrap"
                style={{ left: `${(h / 24) * 100}%`, transform: h === 0 ? "none" : "translateX(-50%)" }}
              >
                {hourLabel(h)}
              </span>
            ))}
          </div>
          {mounted && v.hours[busiest] > 0 && (
            <p className="mt-2 text-xs text-ash/60">
              Busiest around <span className="text-paper">{hourLabel(busiest)}</span>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
