import ActivityFeed from "@/components/dashboard/ActivityFeed";
import SectionTitle from "@/components/dashboard/SectionTitle";
import { requireMember } from "@/lib/auth";
import { query } from "@/lib/db";



export default async function ActivityPart() {
  await requireMember();
  const rows = await query<{ id: number; at: number; text: string }>(
    "SELECT id, at, text FROM activity ORDER BY id DESC LIMIT 60",
  );
  return (
    <section>
      <SectionTitle hint="What the crew did lately.">Activity</SectionTitle>
      <ActivityFeed rows={rows.map((a) => ({ ...a, at: Number(a.at) }))} />
    </section>
  );
}
