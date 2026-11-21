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

  return (
    <div className="panel flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
      <div className="flex items-center gap-3">
        <span
          className={`h-3 w-3 rounded-full ${s.online ? "bg-emerald-400 shadow-[0_0_10px_#34d399]" : "bg-red-bright"}`}
          aria-hidden="true"
        />
        <p className="font-display text-xl tracking-[0.1em] text-paper">
          Server {s.online ? "online" : "offline"}
        </p>
      </div>
      {s.online && (
        <>
          <p className="text-sm text-ash/80">
            <span className="font-display text-lg text-paper">{s.players}</span>
            {s.max ? ` / ${s.max}` : ""} {s.players === 1 ? "player" : "players"}
          </p>
          {s.names.length > 0 && (
            <p className="min-w-0 truncate text-sm text-ash/60">{s.names.join(", ")}</p>
          )}
        </>
      )}
    </div>
  );
}
