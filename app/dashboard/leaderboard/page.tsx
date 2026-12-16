import { Suspense } from "react";
import LiveRefresh from "@/components/dashboard/LiveRefresh";
import LeaderboardPart from "../_parts/Leaderboard";

export const metadata = { title: "Leaderboard" };

export default function Page() {
  return (
    <>
      <LiveRefresh />
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <LeaderboardPart />
      </Suspense>
    </>
  );
}
