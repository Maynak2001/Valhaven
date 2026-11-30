import BadgesPart from "../_parts/Badges";
import BossesPart from "../_parts/Bosses";

export const metadata = { title: "Progress" };

export default function Page() {
  return (
    <div className="space-y-14">
      <BossesPart />
      <BadgesPart />
    </div>
  );
}
