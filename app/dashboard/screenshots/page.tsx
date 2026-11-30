import SectionTitle from "@/components/dashboard/SectionTitle";
import ScreenshotUploader from "@/components/dashboard/ScreenshotUploader";
import ScreenshotGallery from "@/components/ScreenshotGallery";
import { requireMember } from "@/lib/auth";
import { getScreenshots } from "@/lib/data";

export const metadata = { title: "Screenshots" };

export default async function ScreenshotsPage() {
  const user = await requireMember();
  const shots = await getScreenshots();
  return (
    <section>
      <SectionTitle hint="Pictures from the game. They also show on the home page.">Screenshots</SectionTitle>
      <ScreenshotUploader />
      {shots.length > 0 && (
        <div className="mt-6">
          <ScreenshotGallery
            shots={shots.map((s) => ({
              src: `/api/screenshot/${s.id}`,
              caption: s.caption,
              by: s.by,
              id: s.id,
              canDelete: s.user_id === user.id || !!user.is_admin,
            }))}
          />
        </div>
      )}
    </section>
  );
}
