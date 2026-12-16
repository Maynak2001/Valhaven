import { Suspense } from "react";
import SectionTitle from "@/components/dashboard/SectionTitle";
import ServerStatus from "@/components/dashboard/ServerStatus";
import UptimeChart from "@/components/dashboard/UptimeChart";
import { requireMember } from "@/lib/auth";

export const metadata = { title: "Server" };

async function ServerBody() {
  await requireMember();
  return (
    <>
      <Suspense fallback={<div className="h-28 animate-pulse bg-white/5" aria-hidden="true" />}>
        <ServerStatus />
      </Suspense>
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <UptimeChart />
      </Suspense>
    </>
  );
}

export default function ServerPage() {
  return (
    <div className="space-y-8">
      <SectionTitle hint="Is the Valheim server up, who is on it, and how it did lately.">Server</SectionTitle>
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <ServerBody />
      </Suspense>
    </div>
  );
}
