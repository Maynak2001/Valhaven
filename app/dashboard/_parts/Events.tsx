import EventsPanel, { type EventData } from "@/components/dashboard/EventsPanel";
import SectionTitle from "@/components/dashboard/SectionTitle";
import { requireMember } from "@/lib/auth";
import { upcomingEvents } from "@/lib/dashboard-data";
import { query } from "@/lib/db";



export default async function EventsPart() {
  const user = await requireMember();
  const eventRows = await upcomingEvents();
  const rsvpRows = await query<{ event_id: number; user_id: number; status: string; name: string }>(
    `SELECT r.event_id, r.user_id, r.status, u.display_name AS name
     FROM event_rsvp r JOIN users u ON u.id = r.user_id ORDER BY u.display_name`,
  );
  const events: EventData[] = eventRows.map((e) => ({
    ...e,
    rsvps: rsvpRows.filter((r) => r.event_id === e.id),
  }));
  return (
    <section>
      <SectionTitle hint="Raids and builds the crew has planned. Say if you are coming.">Coming up</SectionTitle>
      <EventsPanel events={events} userId={user.id} isAdmin={!!user.is_admin} />
    </section>
  );
}
