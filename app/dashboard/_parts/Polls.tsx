import PollsPanel, { type PollData } from "@/components/dashboard/PollsPanel";
import SectionTitle from "@/components/dashboard/SectionTitle";
import { requireMember } from "@/lib/auth";
import { query } from "@/lib/db";



export default async function PollsPart() {
  const user = await requireMember();
  const pollRows = await query<{ id: number; question: string; closed: number; by: string | null }>(
    `SELECT p.id, p.question, p.closed, u.display_name AS by
     FROM polls p LEFT JOIN users u ON u.id = p.created_by
     ORDER BY p.closed, p.id DESC LIMIT 12`,
  );
  const optionRows = await query<{ id: number; poll_id: number; text: string }>(
    "SELECT id, poll_id, text FROM poll_options ORDER BY poll_id, pos",
  );
  const voteRows = await query<{ poll_id: number; option_id: number; user_id: number; name: string }>(
    "SELECT v.poll_id, v.option_id, v.user_id, u.display_name AS name FROM poll_votes v JOIN users u ON u.id = v.user_id",
  );
  const polls: PollData[] = pollRows.map((p) => ({
    id: p.id,
    question: p.question,
    closed: !!p.closed,
    by: p.by,
    options: optionRows
      .filter((o) => o.poll_id === p.id)
      .map((o) => ({
        id: o.id,
        text: o.text,
        voters: voteRows.filter((v) => v.option_id === o.id).map((v) => ({ id: v.user_id, name: v.name })),
      })),
  }));
  return (
    <section>
      <SectionTitle hint="Quick votes. Tap an answer, tap another to change it.">Polls</SectionTitle>
      <PollsPanel polls={polls} userId={user.id} isAdmin={!!user.is_admin} />
    </section>
  );
}
