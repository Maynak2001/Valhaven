import EventsPart from "../_parts/Events";
import PollsPart from "../_parts/Polls";

export const metadata = { title: "Events & polls" };

export default function Page() {
  return (
    <div className="space-y-14">
      <EventsPart />
      <PollsPart />
    </div>
  );
}
