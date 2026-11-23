import { deletePoll, togglePoll, votePoll } from "@/app/actions";
import PollForm from "@/components/dashboard/PollForm";
import SubmitButton from "@/components/dashboard/SubmitButton";

export type PollData = {
  id: number;
  question: string;
  closed: boolean;
  by: string | null;
  options: { id: number; text: string; voters: { id: number; name: string }[] }[];
};

function Poll({ p, userId, isAdmin }: { p: PollData; userId: number; isAdmin: boolean }) {
  const total = p.options.reduce((n, o) => n + o.voters.length, 0);
  const mine = p.options.find((o) => o.voters.some((v) => v.id === userId))?.id;
  const top = Math.max(...p.options.map((o) => o.voters.length));

  return (
    <li className={`panel p-5 sm:p-6 ${p.closed ? "opacity-80" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display break-words text-xl text-paper">{p.question}</p>
          <p className="mt-1 text-xs text-ash/50">
            {p.by ? `by ${p.by} · ` : ""}
            {total} {total === 1 ? "vote" : "votes"}
          </p>
        </div>
        <span
          className={`font-display border px-3 py-1 text-xs tracking-[0.2em] ${
            p.closed
              ? "border-white/15 text-ash/60"
              : "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
          }`}
        >
          {p.closed ? "CLOSED" : "OPEN"}
        </span>
      </div>

      <ul className="mt-5 space-y-3">
        {p.options.map((o) => {
          const n = o.voters.length;
          const share = total ? Math.round((n / total) * 100) : 0;
          const leading = p.closed && n > 0 && n === top;
          const row = (
            <>
              <span
                className={`absolute inset-y-0 left-0 ${leading ? "bg-amber-300/25" : mine === o.id ? "bg-red-bright/25" : "bg-white/10"}`}
                style={{ width: `${share}%` }}
                aria-hidden="true"
              />
              <span className="relative flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className={`min-w-0 break-words ${mine === o.id ? "text-paper" : "text-ash/90"}`}>
                  {mine === o.id ? "✓ " : ""}
                  {o.text}
                </span>
                <span className="shrink-0 tabular-nums text-ash/70">
                  {n} · {share}%
                </span>
              </span>
            </>
          );
          return (
            <li key={o.id}>
              {p.closed ? (
                <div className="relative overflow-hidden border border-white/10">{row}</div>
              ) : (
                <form action={votePoll}>
                  <input type="hidden" name="poll_id" value={p.id} />
                  <input type="hidden" name="option_id" value={o.id} />
                  <button
                    type="submit"
                    aria-pressed={mine === o.id}
                    className={`relative block w-full cursor-pointer overflow-hidden border text-left transition ${
                      mine === o.id ? "border-red-bright/60" : "border-white/10 hover:border-paper/40"
                    }`}
                  >
                    {row}
                  </button>
                </form>
              )}
              {n > 0 && (
                <p className="mt-1 break-words px-1 text-xs text-ash/50">
                  {o.voters.map((v) => v.name).join(", ")}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {!p.closed && (
        <p className="mt-4 text-xs text-ash/50">
          {mine ? "Tap another answer to change your vote." : "Tap an answer to vote."}
        </p>
      )}

      {isAdmin && (
        <div className="mt-4 flex flex-wrap gap-3 border-t border-white/10 pt-4">
          <form action={togglePoll}>
            <input type="hidden" name="id" value={p.id} />
            <SubmitButton className="btn-grey btn-sm" pendingText="...">
              {p.closed ? "Open again" : "Close poll"}
            </SubmitButton>
          </form>
          <form action={deletePoll}>
            <input type="hidden" name="id" value={p.id} />
            <SubmitButton className="btn-ghost btn-sm" pendingText="...">
              Delete
            </SubmitButton>
          </form>
        </div>
      )}
    </li>
  );
}

export default function PollsPanel({
  polls,
  userId,
  isAdmin,
}: {
  polls: PollData[];
  userId: number;
  isAdmin: boolean;
}) {
  return (
    <div className="space-y-5">
      {polls.length === 0 ? (
        <p className="panel p-6 text-sm text-ash/60">
          No polls right now.{isAdmin ? " Start one below." : ""}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {polls.map((p) => (
            <Poll key={p.id} p={p} userId={userId} isAdmin={isAdmin} />
          ))}
        </ul>
      )}
      {isAdmin && (
        <div className="panel p-5 sm:p-6">
          <p className="font-display mb-4 text-lg text-paper">Start a poll</p>
          <PollForm />
        </div>
      )}
    </div>
  );
}
