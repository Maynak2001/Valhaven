"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { saveThumb } from "@/app/actions";
import { makeThumb } from "@/components/dashboard/ScreenshotUploader";

// Older pictures were saved before small copies existed. While a member has
// this page open, make the missing small copies one by one, in the background.
export default function ThumbBackfill({ ids }: { ids: number[] }) {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current || ids.length === 0) return;
    started.current = true;
    let cancelled = false;
    (async () => {
      let made = 0;
      for (const id of ids) {
        if (cancelled) break;
        try {
          const res = await fetch(`/api/screenshot/${id}`);
          if (!res.ok) continue;
          const thumb = await makeThumb(await res.blob());
          if (!thumb) continue;
          const fd = new FormData();
          fd.set("thumb", new File([thumb], "thumb.jpg", { type: "image/jpeg" }));
          if (await saveThumb(id, fd)) made++;
        } catch {
          break;
        }
      }
      if (made > 0 && !cancelled) router.refresh();
    })();
    return () => {
      cancelled = true;
    };
  }, [ids, router]);

  return null;
}
