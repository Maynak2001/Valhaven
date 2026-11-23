"use client";

import Link from "next/link";
import { useState } from "react";
import { GROUP_INFO, SKILL_NAMES, skillGroup, skillName, type SkillGroup } from "@/lib/skills";

export type Player = {
  id: number;
  name: string;
  image: string | null;
  levels: Record<number, number>; // skill id -> level (of the character they show)
};

type Tab = "overall" | SkillGroup;
const TABS: { id: Tab; label: string }[] = [
  { id: "overall", label: "Overall" },
  { id: "combat", label: GROUP_INFO.combat.label },
  { id: "gathering", label: "Gathering" },
  { id: "movement", label: GROUP_INFO.movement.label },
  { id: "other", label: GROUP_INFO.other.label },
];

const MEDAL = ["text-amber-300", "text-slate-300", "text-orange-400"];

function Face({ p }: { p: Player }) {
  return p.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.image} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-white/20" />
  ) : (
    <span
      className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1b2a2f] text-xs text-paper ring-1 ring-white/15"
      aria-hidden="true"
    >
      {p.name.trim()[0]?.toUpperCase()}
    </span>
  );
}

function Row({ rank, p, value, me }: { rank: number; p: Player; value: number; me: boolean }) {
  return (
    <li className={`flex items-center gap-3 ${me ? "text-paper" : "text-ash/85"}`}>
      <span className={`font-display w-5 shrink-0 text-center text-lg ${MEDAL[rank] ?? "text-ash/50"}`}>
        {rank + 1}
      </span>
      <Face p={p} />
      <Link href={`/crew/${p.id}`} className="min-w-0 flex-1 truncate text-sm hover:text-red-bright">
        {p.name}
        {me && <span className="ml-1 text-xs text-red-bright">(you)</span>}
      </Link>
      <span className="font-display text-lg text-paper">{value}</span>
    </li>
  );
}

// Who is the best at what. Only skills somebody has trained are listed.
export default function Leaderboard({ players, meId }: { players: Player[]; meId: number }) {
  const [tab, setTab] = useState<Tab>("overall");

  const known = (t: number, lv: number) => (SKILL_NAMES[t] || lv >= 1 ? lv : 0);
  const totals = players
    .map((p) => ({
      p,
      total: Object.entries(p.levels).reduce((n, [t, lv]) => n + Math.floor(known(Number(t), lv)), 0),
    }))
    .sort((a, b) => b.total - a.total);

  const skillIds = new Set<number>();
  for (const p of players) {
    for (const [t, lv] of Object.entries(p.levels)) if (lv >= 1) skillIds.add(Number(t));
  }
  const inTab = (t: number) => (tab !== "overall" ? skillGroup(t) === tab : false);
  const cards = [...skillIds]
    .filter(inTab)
    .map((t) => ({
      t,
      top: players
        .filter((p) => (p.levels[t] ?? 0) >= 1)
        .sort((a, b) => b.levels[t] - a.levels[t])
        .slice(0, 3),
    }))
    .sort((a, b) => b.top[0].levels[b.t] - a.top[0].levels[a.t]);

  return (
    <div>
      <div role="tablist" className="mb-5 flex flex-wrap gap-2">
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => setTab(x.id)}
            className={`${tab === x.id ? "btn-red" : "btn-grey"} btn-sm`}
          >
            {x.label}
          </button>
        ))}
      </div>

      {tab === "overall" ? (
        <div className="panel p-5 sm:p-6">
          <p className="mb-4 text-xs uppercase tracking-[0.25em] text-ash/60">
            Total of all skill levels
          </p>
          <ol className="space-y-3">
            {totals.map(({ p, total }, i) => (
              <Row key={p.id} rank={i} p={p} value={total} me={p.id === meId} />
            ))}
          </ol>
        </div>
      ) : cards.length === 0 ? (
        <p className="panel p-6 text-sm text-ash/60">Nobody has trained these skills yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ t, top }) => (
            <li key={t} className="panel p-5">
              <p
                className={`mb-4 text-xs uppercase tracking-[0.25em] ${GROUP_INFO[skillGroup(t)].text}`}
              >
                {skillName(t)}
              </p>
              <ol className="space-y-3">
                {top.map((p, i) => (
                  <Row
                    key={p.id}
                    rank={i}
                    p={p}
                    value={Math.floor(p.levels[t])}
                    me={p.id === meId}
                  />
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
