import fs from "node:fs";
import path from "node:path";

// Optional artwork lives in public/. Every slot falls back to a built-in
// illustration (or is hidden) when no file is present, so the site always works.
const PUBLIC = path.join(process.cwd(), "public");
const EXTS = ["jpg", "jpeg", "png", "webp", "avif"];

/** "images/hero" -> "/images/hero.jpg" if public/images/hero.(jpg|png|...) exists. */
export function firstImage(base: string): string | null {
  for (const ext of EXTS) {
    if (fs.existsSync(path.join(PUBLIC, `${base}.${ext}`))) {
      return `/${base}.${ext}`;
    }
  }
  return null;
}

/** "images/v1" -> "/images/v1.webm" if a video with that name exists. */
export function firstVideo(base: string): string | null {
  for (const ext of ["webm", "mp4"]) {
    if (fs.existsSync(path.join(PUBLIC, `${base}.${ext}`))) {
      return `/${base}.${ext}`;
    }
  }
  return null;
}

/** All images inside public/<dir>, sorted by file name. */
export function listImages(dir: string): string[] {
  const full = path.join(PUBLIC, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => EXTS.includes(f.split(".").pop()?.toLowerCase() ?? ""))
    .sort()
    .map((f) => `/${dir}/${f}`);
}

export function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
