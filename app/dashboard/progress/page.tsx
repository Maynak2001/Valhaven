import { Suspense } from "react";
import BadgesPart from "../_parts/Badges";
import BossesPart from "../_parts/Bosses";

export const metadata = { title: "Progress" };

export default function Page() {
  return (
    <div className="space-y-14">
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <BossesPart />
      </Suspense>
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <BadgesPart />
      </Suspense>
    </div>
  );
}
