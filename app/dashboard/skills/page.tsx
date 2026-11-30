import LiveRefresh from "@/components/dashboard/LiveRefresh";
import SkillsPart from "../_parts/Skills";

export const metadata = { title: "Skills" };

export default function Page() {
  return (
    <>
      <LiveRefresh />
      <SkillsPart />
    </>
  );
}
