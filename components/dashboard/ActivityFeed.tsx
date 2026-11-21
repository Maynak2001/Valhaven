import LocalTime from "@/components/LocalTime";

export type ActivityRow = { id: number; at: number; text: string };

export default function ActivityFeed({ rows }: { rows: ActivityRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="panel p-6 text-sm text-ash/60">
        Nothing yet. It fills up as the crew does things.
      </p>
    );
  }
  return (
    <ul className="panel divide-y divide-white/10">
      {rows.map((r) => (
        <li key={r.id} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm">
          <span className="min-w-0 break-words text-ash/90">{r.text}</span>
          <span className="shrink-0 text-xs text-ash/50">
            <LocalTime ms={r.at} style="short" />
          </span>
        </li>
      ))}
    </ul>
  );
}
