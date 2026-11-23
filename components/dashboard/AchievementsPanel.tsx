import type { BadgeState } from "@/lib/player-badges";

// Badges the player has earned (lit) and the ones still to go (dim, with progress).
export default function AchievementsPanel({
  badges,
  onlyEarned,
}: {
  badges: BadgeState[];
  onlyEarned?: boolean; // used on other players' profiles
}) {
  const earned = badges.filter((b) => b.earnedAt !== null).length;
  const sorted = [...badges]
    .filter((b) => !onlyEarned || b.earnedAt !== null)
    .sort((x, y) => Number(y.earnedAt !== null) - Number(x.earnedAt !== null));
  return (
    <div>
      <p className="mb-4 text-sm text-ash/70">
        <span className="font-display text-xl text-paper">{earned}</span> of {badges.length} earned
      </p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map(({ a, value, earnedAt }) => {
          const done = earnedAt !== null;
          const shown = Math.min(a.goal, Math.floor(value));
          return (
            <li
              key={a.id}
              className={`panel flex gap-4 p-4 ${done ? "border-amber-300/30" : "opacity-60"}`}
            >
              <span
                className={`font-display flex h-12 w-12 shrink-0 items-center justify-center text-2xl ${
                  done
                    ? "bg-amber-300/15 text-amber-200 ring-1 ring-amber-300/50"
                    : "bg-white/5 text-ash/40 ring-1 ring-white/10"
                }`}
                aria-hidden="true"
              >
                {a.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`font-display truncate text-lg ${done ? "text-paper" : "text-ash/80"}`}>
                  {a.name}
                </p>
                <p className="text-xs leading-relaxed text-ash/60">{a.desc}</p>
                {done ? (
                  <p className="mt-1 text-[0.7rem] text-amber-200/80">
                    Earned {new Date(earnedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                ) : (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 bg-white/10">
                      <div className="h-full bg-ash/60" style={{ width: `${(shown / a.goal) * 100}%` }} />
                    </div>
                    <span className="text-[0.7rem] tabular-nums text-ash/60">
                      {shown} / {a.goal}
                    </span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
