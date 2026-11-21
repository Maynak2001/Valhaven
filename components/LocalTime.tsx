"use client";

// Shows a moment in the viewer's own time zone and language. The server renders
// it in its own zone, so the text may differ for a moment: that is expected.
export default function LocalTime({
  ms,
  style = "full",
}: {
  ms: number;
  style?: "full" | "short";
}) {
  const d = new Date(ms);
  const text =
    style === "full"
      ? d.toLocaleString([], {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "numeric",
          minute: "2-digit",
        })
      : d.toLocaleDateString([], { day: "numeric", month: "short" });
  return (
    <time dateTime={d.toISOString()} suppressHydrationWarning>
      {text}
    </time>
  );
}
