import Image from "next/image";
import { getSteamAchievements, type SteamAchievement } from "@/lib/steam";

const date = (ms: number) =>
  new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Tile({ a }: { a: SteamAchievement }) {
  return (
    <li className={`panel flex gap-3 p-3 ${a.achieved ? "border-amber-300/30" : "opacity-60"}`}>
      {a.icon ? (
        <Image
          src={a.icon}
          alt=""
          width={48}
          height={48}
          sizes="48px"
          className={`h-12 w-12 shrink-0 object-cover ${a.achieved ? "ring-1 ring-amber-300/50" : ""}`}
        />
      ) : (
        <span className="h-12 w-12 shrink-0 bg-white/5" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className={`font-display truncate text-base ${a.achieved ? "text-paper" : "text-ash/80"}`}>{a.name}</p>
        <p className="text-xs leading-snug text-ash/60">{a.description || (a.achieved ? "A secret achievement." : "Hidden until unlocked.")}</p>
        {a.achieved && a.at > 0 && <p className="mt-1 text-[0.7rem] text-amber-200/80">{date(a.at)}</p>}
      </div>
    </li>
  );
}

// The player's Valheim achievements from Steam: the ones they have, and the
// rest folded away so the page stays short.
export default async function SteamAchievements({ steamId, who }: { steamId: string; who: string }) {
  const res = await getSteamAchievements(steamId);
  if (res.state === "private") {
    return (
      <p className="panel p-6 text-sm text-ash/70">
        {who} has Steam &quot;Game details&quot; set to private, so Steam does not share the achievements. In
        Steam: Profile, Edit Profile, Privacy Settings, Game details: Public.
      </p>
    );
  }
  if (res.state === "error") {
    return <p className="panel p-6 text-sm text-ash/60">Could not load the Steam achievements right now.</p>;
  }

  const got = res.list.filter((a) => a.achieved).sort((x, y) => y.at - x.at);
  const left = res.list.filter((a) => !a.achieved);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <p className="text-sm text-ash/70">
          <span className="font-display text-xl text-paper">{got.length}</span> of {res.list.length} unlocked
        </p>
        <div className="h-1.5 w-40 bg-white/10">
          <div className="h-full bg-amber-300" style={{ width: `${(got.length / res.list.length) * 100}%` }} />
        </div>
      </div>
      {got.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {got.map((a) => (
            <Tile key={a.id} a={a} />
          ))}
        </ul>
      )}
      {left.length > 0 && (
        <details className="mt-4">
          <summary className="font-display cursor-pointer select-none text-sm tracking-[0.15em] text-ash/70 transition hover:text-paper">
            Still locked ({left.length})
          </summary>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {left.map((a) => (
              <Tile key={a.id} a={a} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
