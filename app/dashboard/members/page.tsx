import Link from "next/link";
import { Suspense } from "react";
import { manageMember } from "@/app/actions";
import Avatar from "@/components/dashboard/Avatar";
import Badge from "@/components/dashboard/Badge";
import SectionTitle from "@/components/dashboard/SectionTitle";
import SubmitButton from "@/components/dashboard/SubmitButton";
import { requireAdmin } from "@/lib/auth";
import { query, USER_COLS, type UserRow } from "@/lib/db";

export const metadata = { title: "Members" };

export default function MembersPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
      <MembersBody />
    </Suspense>
  );
}

async function MembersBody() {
  const user = await requireAdmin();
  const members = await query<UserRow>(`SELECT ${USER_COLS} FROM users ORDER BY approved, id`);
  const pending = members.filter((m) => !m.approved);
  return (
    <section>
      <SectionTitle hint="Approve new people, or remove someone who should not be here.">Members</SectionTitle>
      {pending.length > 0 && (
        <p className="mb-4 border border-red/40 bg-red/10 px-4 py-3 text-sm text-paper">
          {pending.length} {pending.length === 1 ? "person is" : "people are"} waiting for approval.
        </p>
      )}
      <ul className="space-y-3">
        {members.map((m) => (
          <li
            key={m.id}
            className={`panel flex flex-wrap items-center justify-between gap-4 border-l-2 p-4 ${m.approved ? "border-l-transparent" : "border-l-amber-400"}`}
          >
            <div className="flex items-center gap-4">
              <Avatar user={m} />
              <div>
                <p className="font-display text-lg text-paper">
                  {m.approved ? (
                    <Link href={`/crew/${m.id}`} className="hover:text-red-bright">
                      {m.display_name}
                    </Link>
                  ) : (
                    m.display_name
                  )}{" "}
                  <span className="text-sm normal-case tracking-normal text-ash/50">@{m.username}</span>
                </p>
                <div className="mt-1">
                  {m.is_admin ? (
                    <Badge tone="red">Admin</Badge>
                  ) : m.approved ? (
                    <Badge tone="green">Member</Badge>
                  ) : (
                    <Badge tone="grey">Pending</Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {!m.approved && <MemberButton id={m.id} action="approve" label="Approve" primary />}
              {m.approved && !m.is_admin && <MemberButton id={m.id} action="make_admin" label="Make admin" />}
              {m.is_admin && m.id !== user.id && <MemberButton id={m.id} action="remove_admin" label="Remove admin" />}
              {m.approved && m.id !== user.id && <MemberButton id={m.id} action="remove" label="Remove" />}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MemberButton({
  id,
  action,
  label,
  primary,
}: {
  id: number;
  action: string;
  label: string;
  primary?: boolean;
}) {
  return (
    <form action={manageMember}>
      <input type="hidden" name="user_id" value={id} />
      <input type="hidden" name="action" value={action} />
      <SubmitButton className={`${primary ? "btn-red" : "btn-grey"} btn-sm`} pendingText="...">
        {label}
      </SubmitButton>
    </form>
  );
}
