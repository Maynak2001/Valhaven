import UptimeChartLive from "@/components/dashboard/UptimeChartLive";
import { panelConfig } from "@/lib/panel";
import { loadSamples } from "@/lib/server-samples";

// History of the Valheim server. The chart itself is a client component that
// keeps itself up to date; this hands it what the database has so far.
export default async function UptimeChart() {
  if (!panelConfig() && !process.env.VALHEIM_SERVER_HOST) return null;
  const initial = await loadSamples(0);
  return <UptimeChartLive initialNow={initial.now} initialSamples={initial.samples} />;
}
