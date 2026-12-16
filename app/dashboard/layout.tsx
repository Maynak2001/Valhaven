import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import DashboardNav, { type NavItem } from "@/components/dashboard/DashboardNav";
import { getCurrentUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";

export const metadata = { title: { default: "Crew dashboard", template: "%s | Crew dashboard" } };

// Shared by every dashboard page: the login check, the "waiting for approval"
// screen, and the row of links to the other pages.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex-1 bg-[radial-gradient(ellipse_at_50%_0%,#2b1e11,#0a0705_70%)] px-6 pb-24 pt-32">
      <div className="mx-auto max-w-6xl">
        <Suspense fallback={<Skeleton />}>
          <Chrome>{children}</Chrome>
        </Suspense>
      </div>
    </main>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-8" aria-hidden="true">
      <div className="h-9 w-2/3 bg-white/5" />
      <div className="h-24 bg-white/5" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 bg-white/5" />
        ))}
      </div>
      <div className="h-80 bg-white/5" />
    </div>
  );
}

async function Chrome({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/discord");

  if (!user.approved) {
    return (
      <div className="panel mx-auto max-w-xl p-10 text-center">
        <p className="label justify-center after:hidden">Almost there</p>
        <h1 className="h-rune mt-5 text-4xl">Waiting for approval</h1>
        <p className="mt-6 text-paper/80">
          You are logged in as <strong className="text-paper">{user.username}</strong>. An admin has to approve you
          before you can use the crew dashboard. Ask them in Discord, then refresh this page.
        </p>
        <form action={logout} className="mt-8">
          <button className="btn-ghost">Log out</button>
        </form>
      </div>
    );
  }

  const waiting = user.is_admin
    ? Number((await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE approved = 0"))?.n ?? 0)
    : 0;
  const items: NavItem[] = [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/server", label: "Server" },
    { href: "/dashboard/map", label: "World map" },
    { href: "/dashboard/events", label: "Events & polls" },
    { href: "/dashboard/crew", label: "Crew" },
    { href: "/dashboard/skills", label: "Skills" },
    { href: "/dashboard/leaderboard", label: "Leaderboard" },
    { href: "/dashboard/activity", label: "Activity" },
    { href: "/dashboard/progress", label: "Progress" },
    { href: "/dashboard/screenshots", label: "Screenshots" },
    { href: "/dashboard/connection", label: "Connection" },
    ...(user.is_admin ? [{ href: "/dashboard/members", label: "Members", count: waiting }] : []),
  ];

  return (
    <>
      <div className="lg:grid lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-10">
        <DashboardNav items={items} />
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
