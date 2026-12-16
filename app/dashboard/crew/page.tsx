import { Suspense } from "react";
import CrewPart from "../_parts/CrewList";

export const metadata = { title: "Crew" };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
      <CrewPart />
    </Suspense>
  );
}
