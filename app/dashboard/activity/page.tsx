import { Suspense } from "react";
import ActivityPart from "../_parts/Activity";

export const metadata = { title: "Activity" };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
      <ActivityPart />
    </Suspense>
  );
}
