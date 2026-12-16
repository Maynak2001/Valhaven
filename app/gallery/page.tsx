import Link from "next/link";
import ScreenshotGallery from "@/components/ScreenshotGallery";
import { listImages } from "@/lib/assets";
import { getScreenshots } from "@/lib/data";

export const metadata = { title: "Gallery" };

const artwork = [
  { src: "/images/ValheimArt3.jpg", caption: "Valheim" },
  { src: "/images/MistlandsArt3.jpg", caption: "The Mistlands" },
  { src: "/images/Deep North Art 3.jpg", caption: "Deep North" },
  { src: "/images/Valheim Campfire.png", caption: "Around the campfire" },
];

export default async function GalleryPage() {
  const uploaded = await getScreenshots();
  const shots = [
    ...uploaded.map((s) => ({
      src: `/api/screenshot/${s.id}`,
      thumb: `/api/screenshot/${s.id}?s=t`,
      caption: s.caption,
      by: s.by,
      id: s.id,
      tag: s.tag,
      likes: s.likes,
    })),
    ...listImages("screenshots").map((src) => ({ src })),
  ];
  return (
    <main className="min-h-screen flex-1 bg-[radial-gradient(ellipse_at_50%_0%,#241a10,#000_70%)] pb-24 pt-32">
      <div className="mx-auto max-w-6xl px-6 text-center">
        <p className="label justify-center after:hidden">The crew in the world</p>
        <h1 className="h-rune mt-5 text-5xl sm:text-6xl">Gallery</h1>
        <p className="mt-4 text-sm uppercase tracking-[0.25em] text-ash/70">
          {shots.length > 0 ? `${shots.length} pictures` : "Moments from the world"}
        </p>
      </div>
      <div className="mx-auto mt-12 max-w-6xl px-6">
        <ScreenshotGallery shots={shots.length > 0 ? shots : artwork} />
      </div>
      <p className="mx-auto mt-8 max-w-6xl px-6 text-center text-sm text-ash/60">
        Crew members can add their own pictures from the{" "}
        <Link href="/dashboard/screenshots" className="text-paper underline underline-offset-4 hover:text-red-bright">
          dashboard
        </Link>
        .
      </p>
    </main>
  );
}
