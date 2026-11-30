import LiveRefresh from "@/components/dashboard/LiveRefresh";
import LeaderboardPart from "../_parts/Leaderboard";

export const metadata = { title: "Leaderboard" };

export default function Page() {
  return (
    <>
      <LiveRefresh />
      <LeaderboardPart />
    </>
  );
}
