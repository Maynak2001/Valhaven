"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addScreenshot } from "@/app/actions";
import SubmitButton from "@/components/dashboard/SubmitButton";

const MAX_SIDE = 1600;
const MAX_BYTES = 800_000; // the server accepts up to 900 KB

// Shrinks any picture (phone photos are huge) to a JPEG that fits the limit.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  let side = MAX_SIDE;
  for (let attempt = 0; attempt < 3; attempt++) {
    const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    for (const q of [0.84, 0.74, 0.64, 0.54]) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
    side = Math.round(side * 0.75);
  }
  throw new Error("too big");
}

const field =
  "mt-2 w-full border border-paper/20 bg-black/50 px-4 py-3 text-paper outline-none transition placeholder:text-ash/40 focus:border-red-bright";

export default function ScreenshotUploader() {
  const [state, action] = useActionState(addScreenshot, null);
  const form = useRef<HTMLFormElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Clean up after a successful upload.
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function choose(file: File | undefined) {
    setError(null);
    setBlob(null);
    setPreview(null);
    if (!file) return;
    setBusy(true);
    try {
      const out = await shrink(file);
      setBlob(out);
      setPreview(URL.createObjectURL(out));
    } catch {
      setError("Could not read that picture. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      ref={form}
      action={(fd) => {
        if (!blob) {
          setError("Choose a screenshot first.");
          return;
        }
        fd.delete("file");
        fd.set("photo", new File([blob], "screenshot.jpg", { type: "image/jpeg" }));
        action(fd);
      }}
      onReset={() => {
        setBlob(null);
        setPreview(null);
        setError(null);
      }}
      className="panel grid gap-5 p-5 sm:grid-cols-[minmax(0,16rem)_1fr] sm:p-6"
    >
      <label
        className={`relative flex aspect-video cursor-pointer items-center justify-center overflow-hidden border border-dashed text-center text-sm transition ${
          preview ? "border-paper/30" : "border-paper/25 hover:border-paper/60"
        }`}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Preview" className="h-full w-full object-cover" />
        ) : (
          <span className="px-4 text-ash/70">
            {busy ? "Getting it ready..." : "Tap to choose a screenshot"}
          </span>
        )}
        <input
          name="file"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => choose(e.target.files?.[0])}
        />
      </label>

      <div className="flex flex-col">
        <label className="text-sm text-ash/80">
          Caption (optional)
          <input
            name="caption"
            maxLength={120}
            placeholder="First night in the Mistlands"
            className={field}
          />
        </label>
        <p className="mt-2 text-xs text-ash/50">
          Everyone on the site can see it, on the home page too. You can delete it later.
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-4 pt-4">
          <SubmitButton pendingText="Uploading...">Add screenshot</SubmitButton>
          {(error || state) && (
            <p
              role="status"
              className={`text-sm ${!error && state?.ok ? "text-emerald-400" : "text-red-bright"}`}
            >
              {error ?? state?.message}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
