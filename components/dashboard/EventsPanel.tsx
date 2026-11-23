import { deleteEvent, rsvp } from "@/app/actions";
import LocalTime from "@/components/LocalTime";
import EventForm from "@/components/dashboard/EventForm";
import SubmitButton from "@/components/dashboard/SubmitButton";

export type EventData = {
  id: number;
  title: string;
  note: string;
  starts_at: number;
  rsvps: { user_id: number; name: string; status: string }[];
};

const CHOICES = [
  { status: "yes", label: "I'm in" },
  { status: "maybe", label: "Maybe" },
  { status: "no", label: "Can't" },
] as const;

export default function EventsPanel({
  events,
  userId,
  isAdmin,
}: {
  events: EventData[];
  userId: number;
  isAdmin: boolean;
}) {
  return (
    <div className="space-y-5">
      {events.length === 0 ? (
        <p className="panel p-6 text-sm text-ash/60">
          No raid or build planned yet.{isAdmin ? " Add one below." : ""}
        </p>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {events.map((e) => {
            const mine = e.rsvps.find((r) => r.user_id === userId)?.status;
            const names = (st: string) =>
              e.rsvps.filter((r) => r.status === st).map((r) => r.name);
            const yes = names("yes");
            const maybe = names("maybe");
            const no = names("no");
            return (
              <li key={e.id} className="panel flex flex-col p-5">
                <p className="font-display text-xl text-paper">{e.title}</p>
                <p className="mt-1 text-sm text-red-bright">
                  <LocalTime ms={e.starts_at} />
                </p>
                {e.note && (
                  <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-ash/80">
                    {e.note}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {CHOICES.map((c) => (
                    <form key={c.status} action={rsvp}>
                      <input type="hidden" name="id" value={e.id} />
                      <input type="hidden" name="status" value={c.status} />
                      <SubmitButton
                        className={`${mine === c.status ? "btn-red" : "btn-grey"} btn-sm`}
                        pendingText="..."
                      >
                        {c.label}
                      </SubmitButton>
                    </form>
                  ))}
                </div>

                <dl className="mt-4 space-y-1 text-xs text-ash/70">
                  <div>
                    <dt className="inline text-emerald-300">Coming ({yes.length}): </dt>
                    <dd className="inline">{yes.join(", ") || "nobody yet"}</dd>
                  </div>
                  {maybe.length > 0 && (
                    <div>
                      <dt className="inline text-amber-200">Maybe ({maybe.length}): </dt>
                      <dd className="inline">{maybe.join(", ")}</dd>
                    </div>
                  )}
                  {no.length > 0 && (
                    <div>
                      <dt className="inline text-ash/50">Can&apos;t ({no.length}): </dt>
                      <dd className="inline">{no.join(", ")}</dd>
                    </div>
                  )}
                </dl>

                {isAdmin && (
                  <form action={deleteEvent} className="mt-4 border-t border-white/10 pt-3">
                    <input type="hidden" name="id" value={e.id} />
                    <SubmitButton className="btn-ghost btn-sm" pendingText="...">
                      Cancel event
                    </SubmitButton>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {isAdmin && (
        <div className="panel p-5 sm:p-6">
          <p className="font-display mb-4 text-lg text-paper">Plan something</p>
          <EventForm />
        </div>
      )}
    </div>
  );
}
