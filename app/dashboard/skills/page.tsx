import { Suspense } from "react";
import LiveRefresh from "@/components/dashboard/LiveRefresh";
import SkillsPart from "../_parts/Skills";

export const metadata = { title: "Skills" };

export default function Page() {
  return (
    <>
      <LiveRefresh />
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
        <SkillsPart />
      </Suspense>
    </>
  );
}
