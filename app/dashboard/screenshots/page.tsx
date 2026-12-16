import { Suspense } from "react";
import SectionTitle from "@/components/dashboard/SectionTitle";
import ScreenshotUploader from "@/components/dashboard/ScreenshotUploader";
import ScreenshotGallery from "@/components/ScreenshotGallery";
import { requireMember } from "@/lib/auth";
import ThumbBackfill from "@/components/dashboard/ThumbBackfill";
import { getMissingThumbs, getMyLikes, getScreenshots } from "@/lib/data";

export const metadata = { title: "Screenshots" };

// The data is read inside a Suspense boundary so the page shell can show at once.
export default function ScreenshotsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-white/5" aria-hidden="true" />}>
      <ScreenshotsBody />
    </Suspense>
  );
}

async function ScreenshotsBody() {
  const user = await requireMember();
  const [shots, mine, missing] = await Promise.all([getScreenshots(), getMyLikes(user.id), getMissingThumbs()]);
  const liked = new Set(mine);
  return (
    <section>
      <SectionTitle hint="Pictures from the game. They also show on the home page.">Screenshots</SectionTitle>
      <ScreenshotUploader />
      <ThumbBackfill ids={missing} />
      {shots.length > 0 && (
        <div className="mt-6">
          <ScreenshotGallery
            canLike
            shots={shots.map((s) => ({
              src: `/api/screenshot/${s.id}`,
              thumb: `/api/screenshot/${s.id}?s=t`,
              caption: s.caption,
              by: s.by,
              id: s.id,
              tag: s.tag,
              likes: s.likes,
              liked: liked.has(s.id),
              canDelete: s.user_id === user.id || !!user.is_admin,
            }))}
          />
        </div>
      )}
    </section>
  );
}
