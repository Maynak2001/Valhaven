import { Suspense } from "react";
import EventsPart from "../_parts/Events";
import PollsPart from "../_parts/Polls";

export const metadata = { title: "Events & polls" };

export default function Page() {
  return (
    <div className="space-y-14">
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <EventsPart />
      </Suspense>
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <PollsPart />
      </Suspense>
    </div>
  );
}
