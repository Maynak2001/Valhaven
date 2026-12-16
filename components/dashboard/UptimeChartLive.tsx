"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";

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
const TONE_TEXT = { none: "No data", up: "Online", partial: "Went down for a while", down: "Offline" };
const TONE_CLASS = {
  none: "text-ash/60",
  up: "text-emerald-300",
  partial: "text-amber-200",
  down: "text-red-bright",
};

const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const day = (ms: number) => new Date(ms).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
const stamp = (ms: number) => `${day(ms)}, ${time(ms)}`;
function duration(ms: number) {
  if (ms < 90 * MIN) return `${Math.max(1, Math.round(ms / MIN))} min`;
  if (ms < 2 * DAY) return `${Math.round((ms / H) * 10) / 10} h`;
  return `${Math.round((ms / DAY) * 10) / 10} days`;
}
const hourLabel = (h: number) => (h === 0 ? "12 am" : h < 12 ? `${h} am` : h === 12 ? "12 pm" : `${h - 12} pm`);

const W = 1000;
const HT = 260;
const PAD_T = 14;

// Smooth line through the points that never overshoots (each control point
// stays between its neighbours), so a few checks do not invent bumps.
function smooth(pts: [number, number][]) {
  if (pts.length === 0) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const mx = (x1 + x2) / 2;
    d += ` C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  }
  return d;
}

/** Round gauge for the uptime percentage. */
function Ring({ pct, tone: t }: { pct: number | null; tone: string }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const p = pct === null ? 0 : Math.max(0, Math.min(100, pct)) / 100;
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={t}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${c * p} ${c}`}
      />
    </svg>
  );
}

export default function UptimeChartLive({
  initialNow,
  initialSamples,
}: {
  initialNow: number;
  initialSamples: Sample[];
}) {
  const uid = useId().replace(/:/g, "");
  const [samples, setSamples] = useState<Sample[]>(initialSamples);
  const [now, setNow] = useState(initialNow);
  const [live, setLive] = useState<Sample | null>(null);
  const [updated, setUpdated] = useState(0);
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
        const json = (await res.json()) as {
          now: number;
          samples: Sample[];
          live: { at: number; up: number; players: number } | null;
        };
        setNow(json.now);
        setUpdated(json.now);
        setLive(json.live ? [json.live.at, json.live.up, json.live.players] : null);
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
    refresh();
    const timer = setInterval(refresh, 15_000);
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
    // the fresh look at the server counts as the newest point
    const all: Sample[] =
      live && (!samples.length || live[0] > samples[samples.length - 1][0]) ? [...samples, live] : samples;
    const win = all.filter((s) => s[0] >= start);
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
    const incidents = findIncidents(all)
      .filter((i) => (i.end ?? now) >= start)
      .reverse();
    const last = all[all.length - 1];
    let since = last ? last[0] : 0;
    for (let i = all.length - 1; i >= 0 && all[i][1] === last?.[1]; i--) since = all[i][0];
    const hours = Array.from({ length: 24 }, () => ({ sum: 0, n: 0 }));
    for (const [at, , players] of all) {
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
      first: all.length ? all[0][0] : 0,
      hours: hours.map((h) => (h.n ? h.sum / h.n : 0)),
    };
  }, [samples, live, now, start, cfg.step, count]);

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

  const bw = W / count;
  const plotH = HT - PAD_T;
  const xOf = (i: number) => (i + 0.5) * bw;
  const yOf = (n: number) => HT - (n / scale) * plotH;
  // One unbroken line through every slot that has a check; empty stretches are
  // simply bridged. A slot where the server was down counts as 0 players.
  const have = v.buckets.map((b, i) => (b.n > 0 ? i : -1)).filter((i) => i >= 0);
  const runs: number[][] = have.length ? [have] : [];
  const maxOf = (b: Bucket) => (b.up > 0 ? b.max : 0);
  const avgOf = (b: Bucket) => (b.up > 0 ? b.avg : 0);
  const nowTone = !v.last || stale ? "idle" : v.last[1] ? "up" : "down";
  const ringColor = v.uptime === null ? "#bdae90" : v.uptime >= 99 ? "#34d399" : v.uptime >= 90 ? "#fcd34d" : "#ecbc5e";

  const cards: { label: string; value: string; sub: string; tone?: string }[] = [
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
    <div className="space-y-6">
      {/* headline: state + uptime ring + small stats */}
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex items-center gap-3">
            <p className="font-display text-lg tracking-[0.1em] text-paper">Server history</p>
            <span className="flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.2em] text-ash/50">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
              Live
              {mounted && updated > 0 && (
                <span className="normal-case tracking-normal text-ash/40">updated {time(updated)}</span>
              )}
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

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
          <div className="flex items-center gap-5 border border-white/10 bg-white/[0.02] p-4">
            <div className="relative">
              <Ring pct={v.uptime} tone={ringColor} />
              <span className="font-display absolute inset-0 flex items-center justify-center text-xl text-paper">
                {v.uptime === null ? "-" : `${Math.round(v.uptime * 10) / 10}%`}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[0.65rem] uppercase tracking-[0.2em] text-ash/50">Uptime ({cfg.label})</p>
              <p
                className={`font-display mt-1 text-2xl ${
                  nowTone === "up" ? "text-emerald-300" : nowTone === "down" ? "text-red-bright" : "text-ash/70"
                }`}
              >
                {nowTone === "idle" ? "No recent check" : nowTone === "up" ? "Online" : "Offline"}
              </p>
              <p className="mt-0.5 truncate text-xs text-ash/50">
                {!mounted || !v.last
                  ? " "
                  : stale
                    ? `last check ${stamp(v.last[0])}`
                    : `${v.last[1] ? `${v.last[2]} on · ` : ""}for ${duration(now - v.since)}`}
              </p>
              <p className="mt-0.5 text-xs text-ash/40">
                {v.win.length ? `${v.upN} of ${v.win.length} checks up` : "no checks yet"}
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            {cards.map((c) => (
              <div key={c.label} className="border border-white/10 bg-white/[0.02] p-3">
                <dt className="text-[0.65rem] uppercase tracking-[0.2em] text-ash/50">{c.label}</dt>
                <dd className={`font-display mt-1 text-3xl ${c.tone ?? "text-paper"}`}>{c.value}</dd>
                <p className="mt-0.5 min-h-4 truncate text-xs text-ash/50">{c.sub}</p>
              </div>
            ))}
          </dl>
        </div>

        {/* players over time */}
        <p className="mt-6 text-xs uppercase tracking-[0.25em] text-ash/60">Players over time</p>
        <div className="mt-3 grid grid-cols-[1.5rem_1fr] gap-x-2">
          <div className="relative h-56 text-right text-[0.65rem] tabular-nums text-ash/40 sm:h-64" aria-hidden="true">
            <span className="absolute right-0 top-[5%] -translate-y-1/2">{scale}</span>
            <span className="absolute right-0 top-[52%] -translate-y-1/2">{scale / 2}</span>
            <span className="absolute bottom-0 right-0 translate-y-1/2">0</span>
          </div>
          <div>
            <div
              className="relative h-56 touch-pan-y select-none sm:h-64"
              role="img"
              aria-label={`Players on the server, last ${cfg.label}: ${v.uptime === null ? "no data" : `${Math.round(v.uptime * 10) / 10}% uptime`}`}
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setHover(Math.min(count - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * count))));
              }}
              onPointerLeave={() => setHover(null)}
            >
              <svg
                viewBox={`0 0 ${W} ${HT}`}
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`${uid}a`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#34d399" stopOpacity="0.45" />
                    <stop offset="1" stopColor="#34d399" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0, 0.5, 1].map((f) => (
                  <line
                    key={f}
                    x1="0"
                    x2={W}
                    y1={PAD_T + (1 - f) * plotH}
                    y2={PAD_T + (1 - f) * plotH}
                    stroke="white"
                    strokeOpacity={f === 0 ? 0.18 : 0.07}
                    strokeDasharray={f === 0 ? undefined : "4 6"}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {v.buckets.map((b, i) =>
                  b.n > 0 && b.up < b.n ? (
                    <rect
                      key={b.from}
                      x={i * bw}
                      width={bw}
                      y={PAD_T}
                      height={plotH}
                      fill={b.up === 0 ? "rgba(180,58,39,0.35)" : "rgba(252,211,77,0.14)"}
                    />
                  ) : null,
                )}
                {runs.map((run) => {
                  const pts = run.map((i) => [xOf(i), yOf(maxOf(v.buckets[i]))] as [number, number]);
                  const apts = run.map((i) => [xOf(i), yOf(avgOf(v.buckets[i]))] as [number, number]);
                  const line = smooth(pts);
                  return (
                    <g key={run[0]}>
                      <path d={`${line} L${pts[pts.length - 1][0]},${HT} L${pts[0][0]},${HT} Z`} fill={`url(#${uid}a)`} />
                      <path
                        d={line}
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                      <path
                        d={smooth(apts)}
                        fill="none"
                        stroke="#ecbc5e"
                        strokeWidth="1.5"
                        strokeDasharray="5 4"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  );
                })}
              </svg>
              {/* lone points (a run of one slot) */}
              {runs
                .filter((r) => r.length === 1)
                .map((r) => (
                  <span
                    key={r[0]}
                    className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300"
                    style={{ left: `${(xOf(r[0]) / W) * 100}%`, top: `${(yOf(maxOf(v.buckets[r[0]])) / HT) * 100}%` }}
                  />
                ))}
              {hover !== null && hoverBucket && hoverBucket.n > 0 && (
                <>
                  <span
                    className="pointer-events-none absolute inset-y-0 w-px bg-white/30"
                    style={{ left: `${((hover + 0.5) / count) * 100}%` }}
                  />
                  <span
                    className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-300 bg-[#0b1012]"
                    style={{ left: `${((hover + 0.5) / count) * 100}%`, top: `${(yOf(maxOf(hoverBucket)) / HT) * 100}%` }}
                  />
                </>
              )}

              {hover !== null && hoverBucket && (
                <>
                  {mounted && (
                    <div
                      className="pointer-events-none absolute top-2 z-10 w-max max-w-[16rem] border border-white/15 bg-[#0b1012]/95 px-3 py-2 text-xs shadow-xl"
                      style={{
                        left: `${Math.min(84, Math.max(16, ((hover + 0.5) / count) * 100))}%`,
                        transform: "translateX(-50%)",
                      }}
                    >
                      <p className="text-ash/60">
                        {day(hoverBucket.from)}, {time(hoverBucket.from)} – {time(hoverBucket.to)}
                      </p>
                      <p className={`mt-1 font-display text-sm ${TONE_CLASS[tone(hoverBucket)]}`}>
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

            {/* status ribbon, one cell per bucket */}
            <div className="mt-3 flex h-2 gap-px overflow-hidden rounded-full" aria-hidden="true">
              {v.buckets.map((b) => {
                const t = tone(b);
                return (
                  <span
                    key={b.from}
                    className={`min-w-0 flex-1 ${
                      t === "up" ? "bg-emerald-400" : t === "partial" ? "bg-amber-300" : t === "down" ? "bg-red-bright" : "bg-white/10"
                    }`}
                  />
                );
              })}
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

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.7rem] text-ash/60">
          <span className="flex items-center gap-2">
            <span className="h-0.5 w-5 bg-emerald-400" aria-hidden="true" />
            Most players
          </span>
          <span className="flex items-center gap-2">
            <span className="h-0 w-5 border-t border-dashed border-red-bright" aria-hidden="true" />
            Average
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-red-bright/60" aria-hidden="true" />
            Offline
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-amber-300/70" aria-hidden="true" />
            Went down for a while
          </span>
        </div>
        {(young || (mounted && v.first > start + cfg.step * 2)) && (
          <p className="mt-3 text-xs text-ash/50">
            {young
              ? "Just started collecting. The chart fills up as the server is checked."
              : `History starts ${stamp(v.first)}.`}
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel p-5 sm:p-6">
          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-ash/60">Outages</p>
          {v.incidents.length === 0 ? (
            <p className="border border-emerald-400/20 bg-emerald-400/[0.05] px-4 py-3 text-sm text-emerald-300">
              No outages in the last {cfg.label}.
            </p>
          ) : (
            <ul className="divide-y divide-white/10 border border-white/10">
              {v.incidents.slice(0, 5).map((i) => (
                <li key={i.start} className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm">
                  <span className="flex items-center gap-2 text-ash/90">
                    <span
                      className={`h-2 w-2 rounded-full ${i.end === null ? "animate-pulse bg-red-bright" : "bg-amber-300"}`}
                      aria-hidden="true"
                    />
                    {mounted ? stamp(i.start) : " "}
                  </span>
                  <span className={i.end === null ? "text-red-bright" : "text-amber-200"}>
                    {i.end === null ? `ongoing, ${duration(now - i.start)}` : `about ${duration(i.end - i.start)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel p-5 sm:p-6">
          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-ash/60">
            Busiest hours <span className="normal-case tracking-normal text-ash/40">(your time, average players)</span>
          </p>
          <div className="flex h-28 items-end gap-[3px]" aria-hidden="true">
            {mounted &&
              v.hours.map((avg, h) => {
                const k = avg / hourMax;
                return (
                  <span
                    key={h}
                    title={`${hourLabel(h)}: ${Math.round(avg * 10) / 10} players on average`}
                    className="min-w-0 flex-1 rounded-t-sm"
                    style={{
                      height: `${avg > 0 ? Math.max(6, k * 100) : 3}%`,
                      background:
                        h === busiest && avg > 0
                          ? "linear-gradient(#fcd34d,#b8862f)"
                          : `linear-gradient(rgba(52,211,153,${0.35 + k * 0.5}),rgba(52,211,153,${0.1 + k * 0.2}))`,
                    }}
                  />
                );
              })}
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
