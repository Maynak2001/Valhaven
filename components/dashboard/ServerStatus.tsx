import { getServerStatus } from "@/lib/server-status";

// Is the Valheim server up, and who is on it. Shows nothing until
// VALHEIM_SERVER_HOST is set.
export default async function ServerStatus() {
  const s = await getServerStatus();
  if (s === "not-configured") return null;
  if (s === "unavailable") {
    return (
      <p className="panel px-5 py-4 text-sm text-ash/60">
        Server status is not available right now.
      </p>
    );
  }

  const fill = s.online && s.max ? Math.min(100, (s.players / s.max) * 100) : 0;

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="flex items-center gap-4">
          <span className="relative flex h-5 w-5" aria-hidden="true">
            {s.online && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/60" />}
            <span
              className={`relative h-5 w-5 rounded-full ${
                s.online ? "bg-emerald-400 shadow-[0_0_14px_#34d399]" : "bg-red-bright shadow-[0_0_14px_#b43a27]"
              }`}
            />
          </span>
          <div>
            <p className="text-[0.65rem] uppercase tracking-[0.25em] text-ash/50">Valheim server</p>
            <p className={`font-display text-3xl tracking-[0.08em] ${s.online ? "text-emerald-300" : "text-red-bright"}`}>
              {s.online ? "Online" : "Offline"}
            </p>
          </div>
        </div>

        {s.online && (
          <div className="min-w-40 flex-1">
            <p className="text-sm text-ash/80">
              <span className="font-display text-3xl text-paper">{s.players}</span>
              <span className="text-lg text-ash/60">{s.max ? ` / ${s.max}` : ""}</span>{" "}
              {s.players === 1 ? "player" : "players"} on now
            </p>
            {fill > 0 && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300"
                  style={{ width: `${fill}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {s.online && (
        <div className="mt-5 border-t border-white/10 pt-4">
          {s.names.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {s.names.map((n) => (
                <li
                  key={n}
                  className="flex items-center gap-2 border border-white/10 bg-white/[0.03] py-1 pl-1 pr-3 text-sm text-paper"
                >
                  <span className="font-display flex h-6 w-6 items-center justify-center bg-red/30 text-xs uppercase text-red-bright">
                    {n.trim().charAt(0) || "?"}
                  </span>
                  {n}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ash/50">Nobody is on right now.</p>
          )}
        </div>
      )}
    </div>
  );
}
