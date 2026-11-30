import { Suspense } from "react";
import SectionTitle from "@/components/dashboard/SectionTitle";
import ServerStatus from "@/components/dashboard/ServerStatus";
import UptimeChart from "@/components/dashboard/UptimeChart";
import { requireMember } from "@/lib/auth";

export const metadata = { title: "Server" };

export default async function ServerPage() {
  await requireMember();
  return (
    <div className="space-y-8">
      <SectionTitle hint="Is the Valheim server up, who is on it, and how it did lately.">Server</SectionTitle>
      <Suspense fallback={null}>
        <ServerStatus />
      </Suspense>
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <UptimeChart />
      </Suspense>
    </div>
  );
}
